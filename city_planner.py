from itertools import combinations
from copy import deepcopy

from city_data import TRAVEL


def travel_time(family, site):
    return (
        TRAVEL[family["zone"]][site["zone"]]
        + site["walk"]
    )


def departure_time(family, site):
    return (
        1440
        + family["minute"]
        - travel_time(family, site)
        - 25
        - (10 if family["access"] else 0)
    )


def waiting_families(city):
    return [
        family
        for family in city["requests"]
        if not family["back"]
        and family["bed"] is None
        and family["arrival"] <= city["time"]
    ]


def free_capacity(city):
    sites = city["sites"]

    free = [
        site["capacity"] if site["open"] else 0
        for site in sites
    ]

    ids = set()

    for family in city["requests"]:
        if family["id"] in ids:
            raise ValueError("Duplicate family ID")

        ids.add(family["id"])

        if (
            type(family["size"]) is not int
            or family["size"] <= 0
        ):
            raise ValueError("Invalid family size")

        if not 0 <= family["zone"] < len(TRAVEL):
            raise ValueError("Invalid hospital zone")

        if family["back"] or family["bed"] is None:
            continue

        index = family["bed"]

        if type(index) is not int or not 0 <= index < len(sites):
            raise ValueError("Invalid shelter assignment")

        site = sites[index]

        if not site["open"]:
            raise ValueError("Reservation in closed shelter")

        if family["access"] and not site["accessible"]:
            raise ValueError("Accessibility conflict")

        free[index] -= family["size"]

        if free[index] < 0:
            raise ValueError("Shelter capacity exceeded")

    return free


def reason(city, family, site, available):
    if not site["open"]:
        return "Shelter closed"

    if city["time"] < site["opens"]:
        return "Shelter has not opened"

    if city["time"] >= site["closes"]:
        return "Outside operating hours"

    if family["access"] and not site["accessible"]:
        return "Wheelchair access unavailable"

    if city["coldWave"] and not site["heated"]:
        return "Heating required during cold wave"

    if available < family["size"]:
        return "Insufficient beds for whole family"

    a = family["zone"]
    b = site["zone"]

    if a != b and not city["transport"]:
        return "Inter-zone transport unavailable"

    if (
        [a, b] in city["blockedRoutes"]
        or [b, a] in city["blockedRoutes"]
    ):
        return "Route unavailable"

    ready = max(
        city["time"],
        site.get("readyAt", city["time"])
    )

    arrival = ready + travel_time(family, site)

    leave = departure_time(family, site)

    if arrival + 30 > min(leave, site["closes"]):
        return "Insufficient time before departure"

    return None


def eligible_sites(city, family, free):
    return [
        i
        for i, site in enumerate(city["sites"])
        if reason(city, family, site, free[i]) is None
    ]


def allocation(city, mode):
    sites = city["sites"]
    free = free_capacity(city)
    families = waiting_families(city)

    choices = {
        family["id"]: len(
            eligible_sites(city, family, free)
        )
        for family in families
    }

    def priority(family):
        if mode in ("first", "nearest"):
            return (
                family["arrival"],
                family["id"],
            )

        if mode == "scarcity":
            return (
                -family.get("waitRounds", 0),
                choices[family["id"]],
                -int(family["access"]),
                -family["size"],
                family["arrival"],
                family["id"],
            )

        if mode == "large":
            return (
                -family.get("waitRounds", 0),
                -family["size"],
                choices[family["id"]],
                family["arrival"],
                family["id"],
            )

        return (
            -family.get("waitRounds", 0),
            family["arrival"],
            choices[family["id"]],
            family["id"],
        )

    families.sort(key=priority)

    assign = {}
    explanations = {}

    total = 0
    travel = 0
    protected = 0
    access = 0
    age = 0

    for family in families:
        fid = family["id"]
        options = eligible_sites(city, family, free)

        if not options:
            assign[fid] = None

            explanations[fid] = {
                "decision": "Waitlist",
                "reasons": list(dict.fromkeys(
                    reason(city, family, site, free[i])
                    for i, site in enumerate(sites)
                    if site["open"]
                )) or ["No open shelters"],
            }

            continue

        if mode == "first":
            selected = options[0]

        elif mode == "nearest":
            selected = min(
                options,
                key=lambda i: travel_time(family, sites[i])
            )

        else:
            def site_score(i):
                site = sites[i]

                access_penalty = (
                    25
                    if site["accessible"]
                    and not family["access"]
                    else 0
                )

                travel_minutes = travel_time(family, site)

                preparation = max(
                    0,
                    site.get("readyAt", city["time"])
                    - city["time"]
                )

                unused = free[i] - family["size"]

                return (
                    travel_minutes
                    + preparation
                    + access_penalty
                    + unused * 2,
                    i,
                )

            selected = min(options, key=site_score)

        site = sites[selected]
        minutes = travel_time(family, site)

        assign[fid] = selected
        free[selected] -= family["size"]

        total += family["size"]
        travel += minutes * family["size"]
        protected += int(family.get("waitRounds", 0) >= 2)
        access += int(family["access"])

        age += (
            city["time"] - family["arrival"]
        ) * family["size"]

        reasons = [
            "Entire family stays together",
            f"{minutes} minutes simulated travel",
            "Morning departure remains feasible",
        ]

        if family["access"]:
            reasons.append("Wheelchair accessible")

        if site["heated"]:
            reasons.append("Heating available")

        if family["zone"] != site["zone"]:
            reasons.append("Cross-zone placement")

        if site["emergency"]:
            reasons.append("Emergency capacity")

        explanations[fid] = {
            "decision": site["name"],
            "reasons": reasons,
            "leave": departure_time(family, site),
        }

    return {
        "mode": mode,
        "total": total,
        "assign": assign,
        "free": free,
        "travel": travel,
        "accessibleFamilies": access,
        "protectedFamilies": protected,
        "waitingMinutesServed": age,
        "explanations": explanations,
    }


def score(plan):
    return (
        plan["protectedFamilies"],
        plan["total"],
        plan["accessibleFamilies"],
        plan["waitingMinutesServed"],
        -plan["travel"],
    )


def plan_city(city):
    modes = [
        "first",
        "nearest",
        "scarcity",
        "large",
        "oldest",
    ]

    results = [
        allocation(city, mode)
        for mode in modes
    ]

    best = max(results, key=score)

    waiting = sum(
        family["size"]
        for family in waiting_families(city)
    )

    return {
        **best,
        "baseline": results[0]["total"],
        "nearest": results[1]["total"],
        "waiting": waiting,
        "remaining": waiting - best["total"],
        "comparison": {
            result["mode"]: result["total"]
            for result in results
        },
    }


def heating_failure(city, index):
    preview = deepcopy(city)

    if not 0 <= index < len(preview["sites"]):
        raise ValueError("Invalid shelter")

    site = preview["sites"][index]

    if not site["open"]:
        raise ValueError("Shelter is already closed")

    site["open"] = False
    site["heated"] = False

    displaced = []

    for family in preview["requests"]:
        if family["bed"] == index and not family["back"]:
            displaced.append(family["id"])
            family["bed"] = None

    return preview, displaced


def emergency_options(city):
    budget = city["budget"]

    if budget < 0:
        raise ValueError("Invalid emergency budget")

    facilities = [
        i
        for i, site in enumerate(city["sites"])
        if site["emergency"]
        and not site["open"]
        and site["heated"]
    ]

    base = plan_city(city)
    options = []

    for count in range(1, len(facilities) + 1):
        for group in combinations(facilities, count):
            cost = sum(
                city["sites"][i]["cost"]
                for i in group
            )

            if cost > budget:
                continue

            preview = deepcopy(city)

            for i in group:
                site = preview["sites"][i]

                site["open"] = True

                site["readyAt"] = (
                    city["time"] + site["setup"]
                )

            result = plan_city(preview)

            gain = result["total"] - base["total"]

            if gain <= 0:
                continue

            options.append({
                "facilities": [
                    city["sites"][i]["name"]
                    for i in group
                ],
                "indices": list(group),
                "cost": cost,
                "setup": max(
                    city["sites"][i]["setup"]
                    for i in group
                ),
                "additionalPeople": gain,
                "total": result["total"],
                "remaining": result["remaining"],
                "travel": result["travel"],
                "protectedFamilies": result["protectedFamilies"],
                "accessibleFamilies": result["accessibleFamilies"],
            })

    options.sort(
        key=lambda option: (
            -option["protectedFamilies"],
            -option["total"],
            -option["accessibleFamilies"],
            option["cost"],
            option["setup"],
            option["travel"],
        )
    )

    return {
        "budget": budget,
        "withoutActivation": base["total"],
        "recommended": options[0] if options else None,
        "options": options,
    }