from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import app

from city_engine import new_city

from volunteer_engine import (
    dispatch_update,
    dispatch_view,
    initialize_dispatch,
)


def expect_failure(action, description):
    try:
        action()

    except ValueError as error:
        print(f"PASS — {description}")
        print("Reason:", error)
        return

    raise AssertionError(description)


city = new_city(False)

initialize_dispatch(city)

city["inventory"]["blankets"] = 10
city["inventory"]["drinks"] = 10
city["inventory"]["wheelchairs"] = 2

print("\nVOLUNTEER DISPATCH TESTS")
print("-" * 50)

view = dispatch_view(city)

assert len(view["volunteers"]) == 12
assert view["dispatchStats"]["availableVolunteers"] == 12

print("PASS — 12 volunteers initialized")


family_id = dispatch_update(city, {
    "op": "register",
    "size": 4,
    "access": True,
    "minute": 510,
    "zone": 0,
})

family = city["requests"][0]

print("PASS — Family registered:", family_id)


dispatch_update(city, {
    "op": "assign_task",
    "id": family_id,
    "kind": "blanket",
    "volunteerId": "V-01",
})

task_id = city["tasks"][0]["id"]

view = dispatch_view(city)

assert view["availableInventory"]["blankets"] == 6
assert view["reservedInventory"]["blankets"] == 4
assert city["inventory"]["blankets"] == 10

print("PASS — Blanket inventory reserved")
print("Task:", task_id)


expect_failure(
    lambda: dispatch_update(city, {
        "op": "assign_task",
        "id": family_id,
        "kind": "blanket",
        "volunteerId": "V-02",
    }),
    "Duplicate assignment prevented",
)


expect_failure(
    lambda: dispatch_update(city, {
        "op": "assign_task",
        "id": family_id,
        "kind": "drink",
        "volunteerId": "V-01",
    }),
    "Busy volunteer cannot receive another task",
)


expect_failure(
    lambda: dispatch_update(city, {
        "op": "blanket",
        "id": family_id,
        "key": family["key"],
    }),
    "Direct delivery cannot bypass assigned task",
)


expect_failure(
    lambda: dispatch_update(city, {
        "op": "accept_task",
        "taskId": task_id,
        "volunteerId": "V-02",
    }),
    "Incorrect volunteer rejected",
)


dispatch_update(city, {
    "op": "accept_task",
    "taskId": task_id,
    "volunteerId": "V-01",
})

view = dispatch_view(city)

assert view["dispatchStats"]["busyVolunteers"] == 1

print("PASS — Task accepted")


dispatch_update(city, {
    "op": "advance",
    "minutes": 12,
})


expect_failure(
    lambda: dispatch_update(city, {
        "op": "complete_task",
        "taskId": task_id,
        "volunteerId": "V-01",
        "key": "incorrect-ticket",
    }),
    "Incorrect QR ticket rejected",
)

assert city["inventory"]["blankets"] == 10


dispatch_update(city, {
    "op": "complete_task",
    "taskId": task_id,
    "volunteerId": "V-01",
    "key": family["key"],
})

view = dispatch_view(city)

assert family["helped"] is True
assert city["inventory"]["blankets"] == 6
assert view["reservedInventory"]["blankets"] == 0
assert view["dispatchStats"]["completedTasks"] == 1
assert view["dispatchStats"]["averageResponseMinutes"] == 12
assert view["dispatchStats"]["availableVolunteers"] == 12

print("PASS — Verified blanket delivery")
print("PASS — Inventory deducted exactly once")
print("PASS — Response time recorded")


expect_failure(
    lambda: dispatch_update(city, {
        "op": "complete_task",
        "taskId": task_id,
        "volunteerId": "V-01",
        "key": family["key"],
    }),
    "Duplicate completion prevented",
)


dispatch_update(city, {
    "op": "assign_task",
    "id": family_id,
    "kind": "drink",
    "volunteerId": "V-02",
})

drink_task = city["tasks"][-1]["id"]

assert dispatch_view(city)["availableInventory"]["drinks"] == 6


dispatch_update(city, {
    "op": "cancel_task",
    "taskId": drink_task,
    "volunteerId": "V-02",
})

assert dispatch_view(city)["availableInventory"]["drinks"] == 10

print("PASS — Cancellation releases reserved inventory")


dispatch_update(city, {
    "op": "volunteer_availability",
    "volunteerId": "V-03",
    "available": False,
})


expect_failure(
    lambda: dispatch_update(city, {
        "op": "assign_task",
        "id": family_id,
        "kind": "drink",
        "volunteerId": "V-03",
    }),
    "Off-duty volunteer rejected",
)


before = dispatch_view(city)["assistanceQueue"][0]["score"]

dispatch_update(city, {
    "op": "cold_wave",
})

after = dispatch_view(city)["assistanceQueue"][0]["score"]

assert after == before + 25

print("PASS — Cold-wave priority escalation")


dispatch_update(city, {
    "op": "assign_task",
    "id": family_id,
    "kind": "wheelchair",
    "volunteerId": "V-04",
})

wheelchair_task = city["tasks"][-1]["id"]

assert dispatch_view(city)["availableInventory"]["wheelchairs"] == 1

dispatch_update(city, {
    "op": "accept_task",
    "taskId": wheelchair_task,
    "volunteerId": "V-04",
})

dispatch_update(city, {
    "op": "complete_task",
    "taskId": wheelchair_task,
    "volunteerId": "V-04",
    "key": family["key"],
})

assert family["wheelchairAssisted"] is True

assert dispatch_view(city)["availableInventory"]["wheelchairs"] == 2

print("PASS — Reusable wheelchair released after assistance")


print("\nSHARED API TESTS")
print("-" * 50)


with TemporaryDirectory() as folder:

    database = Path(folder) / "test.sqlite"

    with (
        patch.object(app, "TABLE", None),
        patch.object(app, "DB", database),
    ):

        def request(op, **args):
            return app.api({
                "op": op,
                "mode": "city",
                "pin": app.PIN,
                **args,
            })

        code, state = request("read")

        assert code == 200, state
        assert len(state["volunteers"]) == 12

        print("PASS — Dispatch API connected")

        code, state = request(
            "empty",
            rev=state["rev"],
        )

        assert code == 200, state

        code, state = request(
            "register",
            rev=state["rev"],
            size=1,
            access=False,
            minute=510,
            zone=0,
        )

        assert code == 200, state

        family = state["requests"][0]
        old_revision = state["rev"]

        code, assigned = request(
            "assign_task",
            rev=old_revision,
            id=family["id"],
            kind="blanket",
            volunteerId="V-01",
        )

        assert code == 200, assigned

        task_id = assigned["tasks"][-1]["id"]

        code, conflict = request(
            "assign_task",
            rev=old_revision,
            id=family["id"],
            kind="blanket",
            volunteerId="V-02",
        )

        assert code == 409, conflict

        print("PASS — Stale device update rejected")

        code, current = request("read")

        assert code == 200
        assert len(current["tasks"]) == 1

        print("PASS — Assignment persisted in SQLite")

        code, accepted = request(
            "accept_task",
            rev=current["rev"],
            taskId=task_id,
            volunteerId="V-01",
        )

        assert code == 200, accepted

        code, invalid = request(
            "complete_task",
            rev=accepted["rev"],
            taskId=task_id,
            volunteerId="V-01",
            key="invalid",
        )

        assert code == 400, invalid

        code, saved = request("read")

        assert saved["rev"] == accepted["rev"]

        print("PASS — Failed verification leaves revision unchanged")

        code, completed = request(
            "complete_task",
            rev=saved["rev"],
            taskId=task_id,
            volunteerId="V-01",
            key=family["key"],
        )

        assert code == 200, completed
        assert completed["dispatchStats"]["completedTasks"] == 1

        print("PASS — Verified completion persisted")

        code, legacy = app.api({
            "op": "read",
            "pin": app.PIN,
        })

        assert code == 200
        assert len(legacy["sites"]) == 3

        print("PASS — Original simulation preserved")


print("\nALL VOLUNTEER DISPATCH CHECKS PASSED")