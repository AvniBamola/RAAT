from copy import deepcopy
from secrets import compare_digest

from city_engine import (
    require,
    record,
    find_family,
    update_city as original_update,
    city_view as original_view,
)


TASK_TYPES = {
    "blanket": "Blanket delivery",
    "drink": "Warm drink delivery",
    "wheelchair": "Wheelchair assistance",
    "escort": "Family escort",
}

RESOURCES = {
    "blanket": "blankets",
    "drink": "drinks",
    "wheelchair": "wheelchairs",
}

ACTIVE = {"assigned", "accepted"}

DISPATCH_OPERATIONS = {
    "assign_task",
    "accept_task",
    "complete_task",
    "cancel_task",
    "volunteer_availability",
}


def initialize_dispatch(city):
    if "volunteers" not in city:
        names = [
            "Aarav",
            "Ananya",
            "Kabir",
            "Meera",
            "Ishaan",
            "Riya",
            "Dev",
            "Aditi",
            "Arjun",
            "Naina",
            "Kunal",
            "Tara",
        ]

        city["volunteers"] = [
            {
                "id": f"V-{i + 1:02d}",
                "name": name,
                "zone": i % len(city["zones"]),
                "available": True,
                "completed": 0,
                "responseMinutes": 0,
            }
            for i, name in enumerate(names)
        ]

    city.setdefault("tasks", [])
    city.setdefault("nextTaskId", 1)

    for family in city["requests"]:
        family.setdefault("wheelchairAssisted", False)
        family.setdefault("escortCompleted", False)
        family.setdefault("checkedIn", False)


def get_volunteer(city, volunteer_id):
    volunteer = next(
        (
            v for v in city["volunteers"]
            if v["id"] == volunteer_id
        ),
        None,
    )

    require(volunteer is not None, "Unknown volunteer.")

    return volunteer


def get_task(city, task_id):
    task = next(
        (
            task for task in city["tasks"]
            if task["id"] == task_id
        ),
        None,
    )

    require(task is not None, "Unknown task.")

    return task


def active_tasks(city):
    return [
        task for task in city["tasks"]
        if task["status"] in ACTIVE
    ]


def volunteer_task(city, volunteer_id):
    return next(
        (
            task for task in active_tasks(city)
            if task["volunteerId"] == volunteer_id
        ),
        None,
    )


def family_task(city, family_id, kind):
    return next(
        (
            task for task in active_tasks(city)
            if task["familyId"] == family_id
            and task["kind"] == kind
        ),
        None,
    )


def resource_quantity(family, kind):
    if kind in ("blanket", "drink"):
        return family["size"]

    if kind == "wheelchair":
        return 1

    return 0


def available_inventory(city):
    available = dict(city["inventory"])

    for task in active_tasks(city):
        resource = RESOURCES.get(task["kind"])

        if resource:
            available[resource] -= task["quantity"]

    return available


def waiting_minutes(city, family):
    if family["back"] or family.get("checkedIn"):
        return 0

    if family.get("departed"):
        return 0

    return max(
        0,
        city["time"] - family["arrival"]
    )


def assistance_priority(city, family):
    minutes = waiting_minutes(city, family)

    score = 0
    reasons = []

    if city.get("coldWave"):
        score += 25
        reasons.append("Cold wave active")

    wait_score = minutes // 5

    if wait_score:
        score += wait_score
        reasons.append(f"Waiting {minutes} minutes")

    if family["access"]:
        score += 15
        reasons.append("Accessibility assistance requested")

    rounds = family.get("waitRounds", 0)

    if rounds:
        score += rounds * 10
        reasons.append(f"Waitlisted {rounds} times")

    if not family.get("helped"):
        score += 10
        reasons.append("Blankets pending")

    if score >= 60:
        level = "urgent"

    elif score >= 35:
        level = "high"

    else:
        level = "standard"

    return {
        "score": score,
        "level": level,
        "reasons": reasons,
        "waitingMinutes": minutes,
    }


def task_allowed(city, family, kind):
    require(
        isinstance(kind, str) and kind in TASK_TYPES,
        "Unknown assistance type.",
    )

    require(
        not family["back"],
        "Family has already returned.",
    )

    require(
        not family.get("departed"),
        "Family has already departed.",
    )

    require(
        not family.get("checkedIn"),
        "Family has already checked in.",
    )

    if kind == "blanket":
        require(
            not family.get("helped"),
            "Blankets already delivered.",
        )

    elif kind == "drink":
        require(
            not family.get("drink"),
            "Warm drinks already delivered.",
        )

    elif kind == "wheelchair":
        require(
            family["access"],
            "Wheelchair assistance was not requested.",
        )

        require(
            not family.get("wheelchairAssisted"),
            "Wheelchair assistance already completed.",
        )

    elif kind == "escort":
        require(
            family["bed"] is not None,
            "A shelter reservation is required.",
        )

        require(
            not family.get("escortCompleted"),
            "Escort already completed.",
        )

        site = city["sites"][family["bed"]]

        require(
            site["open"] and not site.get("failed"),
            "The assigned shelter is unavailable.",
        )

        require(
            site.get("readyAt", 0) <= city["time"],
            "The shelter is still preparing.",
        )

        require(
            not city.get("coldWave") or site["heated"],
            "Review the unheated shelter before escorting.",
        )


def assign_task(city, data):
    volunteer = get_volunteer(
        city,
        data.get("volunteerId")
    )

    family = find_family(
        city,
        data.get("id")
    )

    kind = data.get("kind")

    task_allowed(city, family, kind)

    require(
        volunteer["available"],
        "Volunteer is off duty.",
    )

    require(
        volunteer_task(city, volunteer["id"]) is None,
        "Volunteer already has an active task.",
    )

    require(
        family_task(city, family["id"], kind) is None,
        "This assistance task is already assigned.",
    )

    quantity = resource_quantity(family, kind)
    resource = RESOURCES.get(kind)

    if resource:
        available = available_inventory(city)

        require(
            available.get(resource, 0) >= quantity,
            f"Insufficient available {resource}.",
        )

    task_id = f"T-{city['nextTaskId']:04d}"
    city["nextTaskId"] += 1

    task = {
        "id": task_id,
        "familyId": family["id"],
        "volunteerId": volunteer["id"],
        "kind": kind,
        "label": TASK_TYPES[kind],
        "zone": family["zone"],
        "quantity": quantity,
        "status": "assigned",
        "assignedAt": city["time"],
        "acceptedAt": None,
        "completedAt": None,
        "cancelledAt": None,
        "cancelReason": None,
        "destination": (
            family["bed"] if kind == "escort" else None
        ),
        "priorityAtAssignment": assistance_priority(
            city, family
        )["score"],
    }

    city["tasks"].append(task)

    record(
        city,
        "TASK_ASSIGNED",
        f"{task_id}: {volunteer['name']} assigned "
        f"{task['label']} for {family['id']}.",
    )


def validate_owner(task, data):
    require(
        task["volunteerId"] == data.get("volunteerId"),
        "This task belongs to another volunteer.",
    )


def accept_task(city, data):
    task = get_task(city, data.get("taskId"))

    validate_owner(task, data)

    require(
        task["status"] == "assigned",
        "Task is no longer awaiting acceptance.",
    )

    family = find_family(city, task["familyId"])

    task_allowed(city, family, task["kind"])

    task["status"] = "accepted"
    task["acceptedAt"] = city["time"]

    record(
        city,
        "TASK_ACCEPTED",
        f"{task['volunteerId']} accepted {task['id']} "
        f"for {family['id']}.",
    )


def release_task(city, task, reason):
    task["status"] = "cancelled"
    task["cancelledAt"] = city["time"]
    task["cancelReason"] = reason

    record(
        city,
        "TASK_CANCELLED",
        f"{task['id']} cancelled. {reason}",
    )


def cancel_task(city, data):
    task = get_task(city, data.get("taskId"))

    validate_owner(task, data)

    require(
        task["status"] in ACTIVE,
        "Only active tasks can be cancelled.",
    )

    release_task(
        city,
        task,
        "Volunteer released the assignment.",
    )


def complete_task(city, data):
    task = get_task(city, data.get("taskId"))

    validate_owner(task, data)

    require(
        task["status"] == "accepted",
        "Accept the task before completing it.",
    )

    family = find_family(city, task["familyId"])

    volunteer = get_volunteer(
        city, task["volunteerId"]
    )

    kind = task["kind"]
    key = data.get("key")

    require(
        isinstance(key, str)
        and compare_digest(
            family["key"].encode(),
            key.strip().lower().encode(),
        ),
        "Ticket verification failed.",
    )

    task_allowed(city, family, kind)

    if kind == "escort":
        require(
            family["bed"] == task["destination"],
            "Shelter assignment has changed.",
        )

    resource = RESOURCES.get(kind)
    quantity = task["quantity"]

    if resource:
        require(
            city["inventory"][resource] >= quantity,
            "Insufficient inventory.",
        )

    if kind == "blanket":
        city["inventory"]["blankets"] -= quantity

        family["helped"] = True
        family["blanketAt"] = city["time"]

        record(
            city,
            "BLANKETS_DELIVERED",
            f"{quantity} blankets delivered to "
            f"{family['id']} by {volunteer['name']}.",
        )

    elif kind == "drink":
        city["inventory"]["drinks"] -= quantity

        family["drink"] = True
        family["drinkAt"] = city["time"]

        record(
            city,
            "DRINKS_DELIVERED",
            f"{quantity} warm drinks delivered to "
            f"{family['id']} by {volunteer['name']}.",
        )

    elif kind == "wheelchair":
        family["wheelchairAssisted"] = True
        family["wheelchairAt"] = city["time"]

        record(
            city,
            "WHEELCHAIR_ASSISTANCE",
            f"{volunteer['name']} completed wheelchair "
            f"assistance for {family['id']}.",
        )

    elif kind == "escort":
        family["escortCompleted"] = True
        family["escortAt"] = city["time"]
        family["escortSite"] = family["bed"]

        site = city["sites"][family["bed"]]

        record(
            city,
            "ESCORT_COMPLETED",
            f"{family['id']} escorted to {site['name']} "
            f"by {volunteer['name']}. "
            "Shelter check-in pending.",
        )

    task["status"] = "completed"
    task["completedAt"] = city["time"]

    duration = max(
        0,
        city["time"] - task["assignedAt"]
    )

    task["responseMinutes"] = duration

    volunteer["completed"] += 1
    volunteer["responseMinutes"] += duration

    record(
        city,
        "TASK_COMPLETED",
        f"{volunteer['name']} completed {task['id']} "
        f"in {duration} simulated minutes.",
    )


def set_availability(city, data):
    volunteer = get_volunteer(
        city,
        data.get("volunteerId")
    )

    available = data.get("available")

    require(
        type(available) is bool,
        "Invalid availability.",
    )

    require(
        volunteer_task(city, volunteer["id"]) is None,
        "Complete or release the current task first.",
    )

    require(
        volunteer["available"] != available,
        "Availability is already set.",
    )

    volunteer["available"] = available

    status = "on duty" if available else "off duty"

    record(
        city,
        "VOLUNTEER_AVAILABILITY",
        f"{volunteer['name']} is now {status}.",
    )


def reconcile_tasks(city):
    for family in city["requests"]:
        if (
            family.get("escortCompleted")
            and family.get("escortSite") != family["bed"]
        ):
            family["escortCompleted"] = False
            family.pop("escortSite", None)

    for task in active_tasks(city):
        family = find_family(city, task["familyId"])

        if (
            task["kind"] == "escort"
            and family["bed"] != task["destination"]
        ):
            release_task(
                city,
                task,
                "Shelter reservation changed.",
            )
            continue

        try:
            task_allowed(city, family, task["kind"])

        except ValueError as error:
            release_task(city, task, str(error))


def protect_direct_delivery(city, data):
    kind = data["op"]

    family = find_family(city, data.get("id"))

    task_allowed(city, family, kind)

    require(
        family_task(city, family["id"], kind) is None,
        "An assigned volunteer is handling this request.",
    )

    resource = RESOURCES[kind]

    require(
        available_inventory(city)[resource]
        >= resource_quantity(family, kind),
        "Supplies are reserved for existing assignments.",
    )


def dispatch_update(city, data):
    initialize_dispatch(city)

    op = data.get("op")

    require(
        isinstance(op, str),
        "Invalid operation.",
    )

    created = None

    if op == "assign_task":
        assign_task(city, data)

    elif op == "accept_task":
        accept_task(city, data)

    elif op == "complete_task":
        complete_task(city, data)

    elif op == "cancel_task":
        cancel_task(city, data)

    elif op == "volunteer_availability":
        set_availability(city, data)

    else:
        if op in ("blanket", "drink"):
            protect_direct_delivery(city, data)

        created = original_update(city, data)

    initialize_dispatch(city)
    reconcile_tasks(city)

    available = available_inventory(city)

    require(
        all(value >= 0 for value in available.values()),
        "Inventory allocation exceeded.",
    )

    return created


def build_queue(city):
    queue = []

    for family in city["requests"]:
        if (
            family["back"]
            or family.get("departed")
            or family.get("checkedIn")
        ):
            continue

        needs = []

        for kind in TASK_TYPES:
            try:
                task_allowed(city, family, kind)

            except ValueError:
                continue

            if family_task(city, family["id"], kind):
                continue

            needs.append(kind)

        if not needs:
            continue

        priority = assistance_priority(city, family)

        queue.append({
            "familyId": family["id"],
            "zone": family["zone"],
            "size": family["size"],
            "access": family["access"],
            "needs": needs,
            **priority,
        })

    queue.sort(
        key=lambda item: (
            -item["score"],
            -item["waitingMinutes"],
            item["familyId"],
        )
    )

    return queue


def dispatch_view(city):
    working = deepcopy(city)

    initialize_dispatch(working)

    result = original_view(working)

    active = active_tasks(working)

    for volunteer in result["volunteers"]:
        task = volunteer_task(
            working,
            volunteer["id"]
        )

        if task:
            volunteer["status"] = (
                "busy"
                if task["status"] == "accepted"
                else "assigned"
            )

            volunteer["currentTask"] = task["id"]

        else:
            volunteer["status"] = (
                "available"
                if volunteer["available"]
                else "offline"
            )

            volunteer["currentTask"] = None

        volunteer["averageResponseMinutes"] = (
            round(
                volunteer["responseMinutes"]
                / volunteer["completed"],
                1,
            )
            if volunteer["completed"]
            else None
        )

    for family in result["requests"]:
        family["assistancePriority"] = (
            assistance_priority(working, family)
            if not family["back"]
            and not family.get("departed")
            and not family.get("checkedIn")
            else None
        )

        family["activeTasks"] = [
            task["id"]
            for task in active
            if task["familyId"] == family["id"]
        ]

    available = available_inventory(working)

    result["availableInventory"] = available

    result["reservedInventory"] = {
        key: value - available[key]
        for key, value in working["inventory"].items()
    }

    result["assistanceQueue"] = build_queue(working)

    completed = [
        task for task in working["tasks"]
        if task["status"] == "completed"
    ]

    result["dispatchStats"] = {
        "totalVolunteers": len(working["volunteers"]),

        "availableVolunteers": sum(
            v["status"] == "available"
            for v in result["volunteers"]
        ),

        "assignedVolunteers": sum(
            v["status"] == "assigned"
            for v in result["volunteers"]
        ),

        "busyVolunteers": sum(
            v["status"] == "busy"
            for v in result["volunteers"]
        ),

        "activeTasks": len(active),

        "completedTasks": len(completed),

        "cancelledTasks": sum(
            task["status"] == "cancelled"
            for task in working["tasks"]
        ),

        "urgentRequests": sum(
            item["level"] == "urgent"
            for item in result["assistanceQueue"]
        ),

        "averageResponseMinutes": (
            round(
                sum(
                    task["responseMinutes"]
                    for task in completed
                ) / len(completed),
                1,
            )
            if completed
            else None
        ),
    }

    return result