from copy import deepcopy
from time import perf_counter

from city_data import create_city
from city_planner import (
    plan_city,
    emergency_options,
    heating_failure,
    free_capacity,
    reason,
    waiting_families,
)


def verify(city, plan):
    free = free_capacity(city)

    for family in waiting_families(city):
        index = plan["assign"][family["id"]]

        if index is None:
            continue

        site = city["sites"][index]

        assert reason(
            city,
            family,
            site,
            free[index]
        ) is None

        free[index] -= family["size"]

        assert free[index] >= 0

    assert free == plan["free"]


city = create_city()

print("\nRAAT CITY NETWORK")
print("-" * 45)

print("Hospitals:", len(city["zones"]))
print("Facilities:", len(city["sites"]))
print("Families:", len(city["requests"]))

print(
    "Regular bed capacity:",
    sum(
        site["capacity"]
        for site in city["sites"]
        if not site["emergency"]
    )
)

print(
    "Total people:",
    sum(f["size"] for f in city["requests"])
)

original = deepcopy(city)

start = perf_counter()

plan = plan_city(city)

elapsed = (perf_counter() - start) * 1000

verify(city, plan)

assert city == original

print("\nNORMAL NIGHT")
print("-" * 45)

print("First fit:", plan["baseline"])
print("Nearest:", plan["nearest"])
print("RAAT:", plan["total"])
print("Remaining:", plan["remaining"])
print("Selected strategy:", plan["mode"])
print("Execution time:", round(elapsed, 2), "ms")

print("\nSTRATEGY COMPARISON")
print("-" * 45)

for name, value in plan["comparison"].items():
    print(name, ":", value)

cold = deepcopy(city)

cold["temperature"] = 2
cold["coldWave"] = True

cold_plan = plan_city(cold)

verify(cold, cold_plan)

print("\nCOLD WAVE SCENARIO")
print("-" * 45)

print("People placed:", cold_plan["total"])
print("People remaining:", cold_plan["remaining"])

for index in cold_plan["assign"].values():
    if index is not None:
        assert cold["sites"][index]["heated"]

start = perf_counter()

recovery = emergency_options(cold)

elapsed = (perf_counter() - start) * 1000

print("\nEMERGENCY RECOVERY")
print("-" * 45)

print("Budget:", recovery["budget"])
print("Options:", len(recovery["options"]))
print("Planning time:", round(elapsed, 2), "ms")

for i, option in enumerate(
    recovery["options"][:3],
    start=1
):
    assert option["cost"] <= cold["budget"]

    print("\nOption", i)
    print("Facilities:", option["facilities"])
    print("Activation cost:", option["cost"])
    print("Setup time:", option["setup"], "minutes")
    print("Additional people:", option["additionalPeople"])
    print("Remaining:", option["remaining"])

confirmed = deepcopy(city)

for family in confirmed["requests"]:
    family["bed"] = plan["assign"].get(family["id"])

free_capacity(confirmed)

failure, displaced = heating_failure(confirmed, 1)

failure_plan = plan_city(failure)

verify(failure, failure_plan)

print("\nHEATING FAILURE")
print("-" * 45)

print("Closed shelter:", confirmed["sites"][1]["name"])
print("Displaced families:", displaced)
print("New placements possible:", failure_plan["total"])
print("Remaining:", failure_plan["remaining"])

for before, after in zip(
    confirmed["requests"],
    failure["requests"]
):
    if before["bed"] != 1:
        assert before["bed"] == after["bed"]

empty = deepcopy(city)

empty["requests"] = []

assert plan_city(empty)["total"] == 0

closed = deepcopy(city)

for site in closed["sites"]:
    site["open"] = False

assert plan_city(closed)["total"] == 0

no_budget = deepcopy(cold)

no_budget["budget"] = 0

assert emergency_options(no_budget)["recommended"] is None

print("\nALL CHECKS PASSED")