from copy import deepcopy
from secrets import token_hex, compare_digest

from city_data import create_city
from city_planner import (
    plan_city,
    free_capacity,
    emergency_options,
    heating_failure,
    departure_time,
    reason,
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def record(city, event, message):
    city.setdefault("history", []).append({
        "time": city["time"],
        "event": event,
        "message": message,
    })

    city["history"] = city["history"][-150:]


def new_city(sample=True):
    city = create_city()

    if not sample:
        city["requests"] = []

    for family in city["requests"]:
        family["key"] = token_hex(8)
        family["waitRounds"] = 0
        family["drink"] = False
        family["departed"] = False

    city["initialBudget"] = city["budget"]
    city["spent"] = 0
    city["schemaVersion"] = 2

    record(
        city,
        "SHIFT_STARTED",
        "City-wide winter response initialized."
    )

    return city


def find_family(city, family_id):
    family = next(
        (
            f for f in city["requests"]
            if f["id"] == family_id
        ),
        None
    )

    require(family is not None, "Unknown family ticket.")
    return family


def get_site(city, index):
    require(
        type(index) is int
        and 0 <= index < len(city["sites"]),
        "Invalid shelter."
    )

    return city["sites"][index]


def register(city, data):
    size = data.get("size")
    access = data.get("access")
    minute = data.get("minute")
    zone = data.get("zone", 0)

    require(
        type(size) is int and 1 <= size <= 6,
        "Enter between 1 and 6 people."
    )

    require(
        type(access) is bool,
        "Invalid accessibility preference."
    )

    require(
        type(minute) is int and 0 <= minute < 1440,
        "Invalid hospital reporting time."
    )

    require(
        type(zone) is int
        and 0 <= zone < len(city["zones"]),
        "Invalid hospital."
    )

    require(
        len(city["requests"]) < 200,
        "Simulation capacity reached."
    )

    number = max(
        (
            int(f["id"].split("-")[1])
            for f in city["requests"]
        ),
        default=100
    ) + 1

    family = {
        "id": f"R-{number}",
        "key": token_hex(8),
        "zone": zone,
        "size": size,
        "access": access,
        "minute": minute,
        "arrival": city["time"],
        "bed": None,
        "helped": False,
        "drink": False,
        "back": False,
        "departed": False,
        "waitRounds": 0,
    }

    city["requests"].append(family)

    hospital = city["zones"][zone]["hospital"]

    record(
        city,
        "REGISTRATION",
        f"{family['id']} registered at {hospital}."
    )

    return family["id"]


def apply_plan(city):
    proposal = plan_city(city)

    require(
        proposal["total"] > 0,
        "No new feasible placements."
    )

    for family in city["requests"]:
        family_id = family["id"]

        if family["back"] or family["bed"] is not None:
            continue

        if family_id not in proposal["assign"]:
            continue

        index = proposal["assign"][family_id]

        if index is None:
            family["waitRounds"] = (
                family.get("waitRounds", 0) + 1
            )
            continue

        family["bed"] = index
        family["reservedAt"] = city["time"]
        family["waitRounds"] = 0

    free_capacity(city)

    record(
        city,
        "PLACEMENTS_CONFIRMED",
        f"{proposal['total']} people received reservations."
    )


def toggle_site(city, index):
    site = get_site(city, index)

    require(
        not site["emergency"],
        "Emergency facilities require approved activation."
    )

    if site["open"]:
        site["open"] = False
        displaced = []

        for family in city["requests"]:
            if family["bed"] == index:
                family["bed"] = None
                family["departed"] = False
                family["arrival"] = city["time"]
                displaced.append(family["id"])

        record(
            city,
            "SHELTER_CLOSED",
            f"{site['name']} closed. "
            f"{len(displaced)} families displaced."
        )

    else:
        require(
            not site.get("failed", False),
            "Repair heating before reopening."
        )

        site["open"] = True

        record(
            city,
            "SHELTER_REOPENED",
            f"{site['name']} reopened."
        )


def activate_emergency(city, indices):
    require(
        isinstance(indices, list)
        and 1 <= len(indices) <= 5
        and all(type(i) is int for i in indices)
        and len(indices) == len(set(indices)),
        "Invalid emergency facilities."
    )

    options = emergency_options(city)["options"]

    selected = next(
        (
            option for option in options
            if sorted(option["indices"]) == sorted(indices)
        ),
        None
    )

    require(
        selected is not None,
        "Recovery plan is no longer available."
    )

    require(
        selected["cost"] <= city["budget"],
        "Insufficient emergency budget."
    )

    for index in indices:
        site = get_site(city, index)

        require(
            site["emergency"]
            and not site["open"]
            and site["heated"],
            "Facility is unavailable."
        )

        site["open"] = True
        site["readyAt"] = city["time"] + site["setup"]

    city["budget"] -= selected["cost"]
    city["spent"] += selected["cost"]

    names = ", ".join(selected["facilities"])

    record(
        city,
        "EMERGENCY_ACTIVATED",
        f"{names} approved for ₹{selected['cost']}."
    )


def fail_heating(city, index):
    site = get_site(city, index)

    require(
        site["open"] and site["heated"],
        "Select an open heated facility."
    )

    require(
        not site["emergency"],
        "Select a regular shelter for this simulation."
    )

    updated, displaced = heating_failure(city, index)

    city.clear()
    city.update(updated)

    city["sites"][index]["failed"] = True

    for family in city["requests"]:
        if family["id"] in displaced:
            family["arrival"] = city["time"]
            family["departed"] = False

    record(
        city,
        "HEATING_FAILURE",
        f"{site['name']} lost heating. "
        f"{len(displaced)} families displaced."
    )


def assist(city, family, data):
    op = data["op"]
    key = data.get("key")

    require(
        isinstance(key, str)
        and compare_digest(
            family["key"].encode(),
            key.encode()
        ),
        "Check the ticket code."
    )

    require(
        not family["back"],
        "Family has already returned."
    )

    if op == "blanket":
        require(
    not family.get("helped", False)
    and not family.get("checkedIn", False)
    and not family.get("departed", False),
    "Blankets already delivered or no longer required."
)

        require(
            city["inventory"]["blankets"] >= family["size"],
            "Insufficient blankets."
        )

        city["inventory"]["blankets"] -= family["size"]
        family["helped"] = True
        family["blanketAt"] = city["time"]

        record(
            city,
            "BLANKETS_DELIVERED",
            f"{family['size']} blankets delivered "
            f"to {family['id']}."
        )

    elif op == "drink":
        require(
            not family.get("drink", False),
            "Warm drinks already delivered."
        )

        require(
            city["inventory"]["drinks"] >= family["size"],
            "Insufficient warm drinks."
        )

        city["inventory"]["drinks"] -= family["size"]
        family["drink"] = True
        family["drinkAt"] = city["time"]

        record(
            city,
            "DRINKS_DELIVERED",
            f"Warm drinks delivered to {family['id']}."
        )

    elif op == "depart":
        require(
            family["bed"] is not None,
            "No shelter reservation."
        )

        require(
            not family.get("departed", False),
            "Departure already acknowledged."
        )

        family["departed"] = True
        family["departedAt"] = city["time"]

        record(
            city,
            "DEPARTURE",
            f"{family['id']} departed for hospital."
        )

    elif op == "return":
        require(
            family["bed"] is not None,
            "No current shelter placement."
        )

        family["back"] = True
        family["returnedAt"] = city["time"]
        family["bed"] = None

        record(
            city,
            "HOSPITAL_RETURN",
            f"{family['id']} returned to hospital."
        )


def update_city(city, data):
    op = data.get("op")
    created = None

    if op == "register":
        created = register(city, data)

    elif op == "apply":
        apply_plan(city)

    elif op == "toggle":
        toggle_site(city, data.get("index"))

    elif op == "cold_wave":
        city["coldWave"] = True
        city["temperature"] = -2

        record(
            city,
            "COLD_WAVE",
            "Simulated temperature dropped to -2°C."
        )

    elif op == "normal_weather":
        city["coldWave"] = False
        city["temperature"] = 4

        record(
            city,
            "WEATHER_RECOVERY",
            "Simulated temperature returned to 4°C."
        )

    elif op == "heating_failure":
        fail_heating(city, data.get("index"))

    elif op == "repair":
        site = get_site(city, data.get("index"))

        require(
            site.get("failed", False),
            "No heating failure recorded."
        )

        site["heated"] = True
        site["failed"] = False
        site["open"] = True

        record(
            city,
            "HEATING_RESTORED",
            f"{site['name']} heating restored."
        )

    elif op == "activate":
        activate_emergency(city, data.get("indices"))

    elif op == "advance":
        minutes = data.get("minutes")

        require(
            type(minutes) is int and 1 <= minutes <= 120,
            "Advance by 1–120 minutes."
        )

        require(
            city["time"] + minutes <= 2160,
            "Simulation ends at noon."
        )

        city["time"] += minutes

        record(
            city,
            "TIME_ADVANCED",
            f"Simulation advanced by {minutes} minutes."
        )

    elif op == "transport":
        city["transport"] = not city["transport"]

        record(
            city,
            "TRANSPORT",
            "Emergency transport availability changed."
        )

    elif op == "surge":
        from random import Random

        require(
            len(city["requests"]) + 20 <= 200,
            "Insufficient simulation capacity."
        )

        rng = Random(42 + len(city["requests"]))

        for _ in range(20):
            register(city, {
                "zone": rng.randrange(len(city["zones"])),
                "size": rng.randint(1, 4),
                "access": rng.random() < 0.2,
                "minute": rng.randrange(420, 601, 15),
            })

        record(
            city,
            "DEMAND_SURGE",
            "20 additional families arrived."
        )

    elif op in (
        "blanket",
        "drink",
        "depart",
        "return",
        "earlier",
        "reserve",
    ):
        family = find_family(city, data.get("id"))

        require(
            not family["back"],
            "Family has already returned."
        )

        if op == "earlier":
            require(
                family["minute"] >= 30,
                "Cannot move into the previous day."
            )

            family["minute"] -= 30

            record(
                city,
                "APPOINTMENT_CHANGED",
                f"{family['id']} reporting moved "
                "30 minutes earlier."
            )

        elif op == "reserve":
            index = data.get("index")
            site = get_site(city, index)

            require(
                family["bed"] is None,
                "Family already has a reservation."
            )

            available = free_capacity(city)[index]

            problem = reason(
                city,
                family,
                site,
                available
            )

            require(
                problem is None,
                problem or "Unavailable shelter."
            )

            family["bed"] = index
            family["reservedAt"] = city["time"]
            family["waitRounds"] = 0

            record(
                city,
                "MANUAL_RESERVATION",
                f"{family['id']} assigned to {site['name']}."
            )

        else:
            assist(city, family, data)

    else:
        raise ValueError("Unknown city operation.")

    free_capacity(city)

    return created


def city_view(city):
    result = deepcopy(city)

    result["free"] = list(free_capacity(city))
    result["proposal"] = plan_city(city)

    for family in result["requests"]:
        index = family["bed"]

        if index is not None:
            site = city["sites"][index]

            family["leaveBy"] = departure_time(
                family,
                site
            )

            family["minutesUntilDeparture"] = (
                family["leaveBy"] - city["time"]
            )

            family["departureOverdue"] = (
                not family.get("departed", False)
                and city["time"] > family["leaveBy"]
            )

            family["heatingReview"] = (
                city["coldWave"] and not site["heated"]
            )

            family["preparing"] = (
                site.get("readyAt", 0) > city["time"]
            )

        else:
            family["leaveBy"] = None
            family["departureOverdue"] = False
            family["heatingReview"] = False
            family["preparing"] = False

        family["waitingMinutes"] = (
            max(0, city["time"] - family["arrival"])
            if index is None and not family["back"]
            else 0
        )

    return result