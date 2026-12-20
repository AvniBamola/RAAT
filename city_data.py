from random import Random


ZONES = [
    {
        "id": 0,
        "name": "Rajpur",
        "hospital": "Aarogya Hospital",
        "x": 57,
        "y": 18,
        "demand": 16,
    },
    {
        "id": 1,
        "name": "Prem Nagar",
        "hospital": "Sanjeevani Hospital",
        "x": 19,
        "y": 43,
        "demand": 9,
    },
    {
        "id": 2,
        "name": "ISBT",
        "hospital": "Jeevan Hospital",
        "x": 43,
        "y": 81,
        "demand": 14,
    },
    {
        "id": 3,
        "name": "Raipur",
        "hospital": "Sparsh Hospital",
        "x": 82,
        "y": 43,
        "demand": 8,
    },
    {
        "id": 4,
        "name": "Patel Nagar",
        "hospital": "Karuna Hospital",
        "x": 48,
        "y": 54,
        "demand": 13,
    },
]


REGULAR = [
    ("Asha", 0, 8, True, True, 12),
    ("Kiran", 0, 10, False, True, 8),
    ("Noor", 0, 6, False, True, 15),

    ("Udaan", 1, 12, True, True, 10),
    ("Saanjh", 1, 8, False, True, 7),
    ("Deep", 1, 6, False, False, 13),

    ("Sahara", 2, 10, True, True, 9),
    ("Disha", 2, 8, False, True, 12),
    ("Aman", 2, 8, False, True, 6),

    ("Umang", 3, 12, True, True, 14),
    ("Shanti", 3, 10, False, True, 9),
    ("Jyoti", 3, 6, False, False, 11),

    ("Prerna", 4, 8, True, True, 8),
    ("Naman", 4, 10, False, True, 15),
    ("Sakhi", 4, 6, True, True, 10),
]


EMERGENCY = [
    ("Rajpur Community Hall", 0, 18, True, 2500, 20),
    ("Prem Nagar Transit Hall", 1, 12, False, 1400, 15),
    ("Southern Relief Centre", 2, 20, True, 3200, 25),
    ("Raipur Community Hall", 3, 15, True, 2100, 20),
    ("Central Winter Hall", 4, 10, True, 1200, 10),
]


TRAVEL = [
    [0, 35, 40, 25, 22],
    [35, 0, 27, 45, 23],
    [40, 27, 0, 34, 15],
    [25, 45, 34, 0, 24],
    [22, 23, 15, 24, 0],
]


def create_sites():
    sites = []

    offsets = [
        (-9, -6),
        (10, -4),
        (-5, 10),
    ]

    for i, item in enumerate(REGULAR):
        name, zone, capacity, access, heated, walk = item

        dx, dy = offsets[i % 3]
        hospital = ZONES[zone]

        sites.append({
            "id": i,
            "name": name,
            "zone": zone,
            "capacity": capacity,
            "accessible": access,
            "heated": heated,
            "walk": walk,
            "open": True,
            "emergency": False,
            "cost": 0,
            "setup": 0,
            "opens": 1080 + (i % 3) * 30,
            "closes": 1920 + (i % 3) * 30,
            "x": hospital["x"] + dx,
            "y": hospital["y"] + dy,
        })

    for item in EMERGENCY:
        name, zone, capacity, access, cost, setup = item

        hospital = ZONES[zone]

        sites.append({
            "id": len(sites),
            "name": name,
            "zone": zone,
            "capacity": capacity,
            "accessible": access,
            "heated": True,
            "walk": 12,
            "open": False,
            "emergency": True,
            "cost": cost,
            "setup": setup,
            "opens": 1080,
            "closes": 2040,
            "x": hospital["x"] + 8,
            "y": hospital["y"] + 9,
        })

    return sites


def create_requests(seed=42):
    rng = Random(seed)
    requests = []

    for zone in ZONES:
        for _ in range(zone["demand"]):
            number = 101 + len(requests)

            requests.append({
                "id": f"R-{number}",
                "zone": zone["id"],
                "size": rng.choice([1, 2, 2, 3, 3, 4]),
                "access": rng.random() < 0.20,
                "minute": rng.choice([
                    420, 450, 480, 510,
                    540, 570, 600
                ]),
                "arrival": rng.randint(1140, 1420),
                "bed": None,
                "helped": False,
                "back": False,
                "waitRounds": 0,
            })

    requests[0].update({
        "size": 4,
        "access": True,
        "minute": 480,
        "arrival": 1140,
    })

    return sorted(
        requests,
        key=lambda family: (
            family["arrival"],
            family["id"]
        )
    )


def create_city(seed=42):
    return {
        "zones": [dict(zone) for zone in ZONES],
        "sites": create_sites(),
        "requests": create_requests(seed),
        "time": 1427,
        "temperature": 4,
        "coldWave": False,
        "budget": 5000,
        "transport": True,
        "blockedRoutes": [],
        "inventory": {
            "blankets": 100,
            "drinks": 120,
            "wheelchairs": 8,
        },
        "history": [],
    }