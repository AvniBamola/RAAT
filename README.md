<div align="center">

# RAAT · रात &nbsp; — &nbsp; A Warmer Wait

**AWS Bharat Builds Winter Hackathon 2026 &nbsp; · &nbsp; Social Impact**

A winter-night shelter coordination system for families waiting outside hospitals in Dehradun, Uttarakhand.

[Follow a family](#one-night) &nbsp; · &nbsp; [Explore the city](#city) &nbsp; · &nbsp; [See the planner](#planner) &nbsp; · &nbsp; [Run locally](#run) &nbsp; · &nbsp; [Architecture](#architecture)

<a href="#one-night"><img src="./docs/raat/winter-night.webp" width="100%" alt="A family waits under a streetlight outside a Himalayan hospital. A volunteer approaches with a blanket. When the city sleeps, some families are still waiting."></a>

<sub>THE OPENING SCENE &nbsp; / &nbsp; 8 people · 7 beds · 1 hospital</sub>

</div>

<a id="one-night"></a>

## 11:47 PM &nbsp; · &nbsp; Can we stay together?

A daughter and her father are waiting outside a hospital. He uses a wheelchair. They need to be back at **8:30 AM**. The closest shelter has two beds upstairs. Another has a step-free entrance, but only one bed left.

A citywide count would show three empty beds. **This family has nowhere suitable to go.**

RAAT keeps the pair on one ticket. While the coordinator searches for an accessible place for both, a volunteer can bring blankets. If a heated hall opens, the coordinator can reconsider the same request without asking the family to register again.

> **The question behind RAAT**  
> Where can this family spend the night together, who can help them while they wait, and when do they need to leave to get back on time?

This is a fictional walkthrough. The opening scene introduces the problem at one hospital. The full simulation expands it across Dehradun.

<a id="city"></a>

## One city. Many hands.

<div align="center">

| Hospitals | Regular shelters | Heated standby sites | Starting requests | Volunteers |
| :---: | :---: | :---: | :---: | :---: |
| **5** | **15** | **5** | **60 families** | **12** |

<img src="./docs/raat/winter-town.webp" width="100%" alt="RAAT's five bilingual workspace entrances connected by lamplit roads beneath snow-covered mountains.">

<sub>Five workspaces share one simulated shift. Counts in the illustration reflect one moment in that shift.</sub>

</div>

| Workspace | The decision | What the operator does |
| --- | --- | --- |
| [Family assistance](frontend/src/components/Kiosk.tsx) | What does the family need? | Register the group, record wheelchair access and return time, and issue a QR ticket. |
| [Hospital desk](frontend/src/components/FacilityDesk.tsx) | Who is still waiting here? | Review requests for one hospital and coordinate morning returns. |
| [City Command](frontend/src/components/Dashboard.tsx) | Where can people stay tonight? | Compare placements, inspect routes, simulate disruptions and approve emergency capacity. |
| [Shelter manager](frontend/src/components/FacilityDesk.tsx) | What can this facility accommodate? | Review a single facility’s capacity, assigned families and operating status. |
| [Volunteer](frontend/src/components/Volunteer.tsx) | Who needs help next? | Pick up assigned work and verify the family ticket before recording delivery. |

**Two things can be true at once.** The family can have received blankets and still need a bed. A bed can be reserved while the family is still outside. RAAT tracks assistance separately from placement. A reservation alone cannot establish that anyone reached a shelter.

---

## Midnight &nbsp; · &nbsp; The temperature falls to −2°C

A cold wave changes which shelters qualify. Twenty more families arrive. The coordinator has **₹5,000** to open heated spaces. Which combination helps the most people, and how long will it take?

### One recorded simulation run

| Measure | Before recovery | With the recommended plan |
| --- | ---: | ---: |
| Family requests | 80 | 80 |
| People covered by the proposed allocation | 116 | **153** |
| People still without a proposed bed | 85 | **48** |
| Activation budget remaining | ₹5,000 | **₹300** |

> **Recommended opening · ₹4,700 · 20 minutes to prepare**  
> Prem Nagar Transit Hall, Raipur Community Hall and Central Winter Hall together make room for **37 additional people**.

The coordinator can compare alternatives before approving the expense. The 48 people left without a proposed bed are the next operational priority. They remain visible even when the city has spent most of its budget.

<details>
<summary><strong>How to read these numbers</strong></summary>

The run began with 60 family requests, then added 20. The resulting 80 requests represented 201 people. The recovery output reported 153 people covered, 37 additional people and 48 remaining. The original proposal therefore covered 153 − 37 = 116 people, leaving 48 + 37 = 85.

These are projected placements in a fictional scenario. They do not measure verified arrivals or real-world impact. Existing reservations, previous incidents and the order of actions can change the result.

</details>

<a id="planner"></a>

## How RAAT chooses a shelter

### 01 &nbsp; Find a feasible stay

The [city planner](city_planner.py) subtracts existing reservations from available capacity. It then checks each waiting family against each site.

| Constraint | A proposal must satisfy |
| --- | --- |
| Family size | The whole group fits at one site. |
| Access | A wheelchair request requires an accessible site. |
| Winter conditions | The site is open and has heating during a cold wave. |
| Travel | The route is available and cross-zone travel has transport. |
| Time | After preparation and travel, at least 30 minutes remain before the earlier of closing time and required departure. |

When no site works, the planner returns reasons such as insufficient beds for the whole family or an unavailable route. Those reasons tell the coordinator whether another bed, a different route or a heated facility would help.

### 02 &nbsp; Compare five ways to allocate beds

A simple first-fit pass can give the only accessible room to a family that could stay elsewhere. RAAT compares five greedy strategies on the same shift.

| Strategy | Starting point |
| --- | --- |
| First fit | Process arrivals in order and take the first eligible site. |
| Nearest | Process arrivals in order and take the shortest feasible trip. |
| Scarcity | Prioritize repeated waits and families with fewer options. |
| Larger groups | Give larger families earlier consideration after accounting for repeated waits. |
| Oldest requests | Favor repeated waits and earlier arrivals. |

The planner first compares how many families with at least two unsuccessful rounds receive a placement. Ties are broken by people accommodated, accessible requests served, cumulative waiting time served and finally lower travel. This makes the fairness decision explicit. The best of five candidates is a heuristic, with no guarantee of a global optimum or a bed for every family.

### 03 &nbsp; Test emergency openings before committing

With five eligible standby sites, there are **31 non-empty combinations**. The planner tries affordable groups on copies of the shift, recalculates placements and discards options that add no coverage. Sites prepare in parallel, so the slowest opening sets the group’s preparation time.

The recommendation weighs repeatedly waitlisted families, total coverage, accessible placements, cost, preparation time and travel. **A coordinator approves activation.** A facility that is still preparing has a future ready time.

---

## While the family waits &nbsp; · &nbsp; Volunteer dispatch

[City Command](frontend/src/components/VolunteerDispatch.tsx) and the [dispatch engine](volunteer_engine.py) coordinate blankets, warm drinks, wheelchair assistance and escorts.

1. **Assign.** The coordinator selects a family, a need and an available volunteer. The backend reserves the required stock and rejects conflicting assignments.
2. **Accept.** The assigned volunteer acknowledges the task. A different volunteer cannot accept it under their own identifier.
3. **Verify.** The family presents its ticket. A mismatched code leaves the task and inventory unchanged.
4. **Complete.** Consumables are deducted once. Reusable wheelchair capacity returns to the pool. Cancelling a task releases its reservation.

<details>
<summary><strong>Why did this request move up the queue?</strong></summary>

| Simulation rule | Priority points |
| --- | ---: |
| Each full five minutes since arrival | +1 |
| Cold wave active | +25 |
| Wheelchair access required | +15 |
| Each unsuccessful waitlist round | +10 |
| Blanket assistance pending | +10 |

A score of 35 reaches high priority. A score of 60 reaches urgent priority. A cold wave adds the same points to everyone, so it can raise urgency without changing the relative order. These are operational rules for a simulation and have no clinical validation.

</details>

## 7:40 AM &nbsp; · &nbsp; Time to head back

Suppose the father and daughter receive an accessible placement with a 15-minute return trip. Their appointment is at 8:30 AM.

| Morning calculation | Time |
| --- | ---: |
| Hospital reporting time | 8:30 AM |
| Less 15 minutes for travel and walking | 8:15 AM |
| Less 25 minutes of preparation margin | 7:50 AM |
| Less 10 minutes for accessibility | **7:40 AM** |

The [shift engine](city_engine.py) derives departure reminders from the simulated clock. Move the appointment 30 minutes earlier and the same family needs to leave at **7:10 AM**. That is why the planner asks about tomorrow morning before it offers a bed tonight.

<a id="run"></a>

## Run RAAT locally

Use Python 3.10+, Node.js 22.12+ and npm. The commands below assume macOS or a compatible shell. The local demo uses SQLite and needs no AWS account.

**Terminal 1 &nbsp; · &nbsp; Start the Python API**

```bash
git clone https://github.com/AvniBamola/RAAT.git
cd RAAT
bash run.command
```

Keep this terminal open. It prints the demo access code. The backend listens on port 8080.

**Terminal 2 &nbsp; · &nbsp; Start the React application**

From the cloned repository root, run

```bash
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). Choose **Begin tonight’s response** and enter the demo code. Port 8080 serves the original prototype at its root. Use the Vite URL for the illustrated city experience.

<details>
<summary><strong>Try the three-device walkthrough in under three minutes</strong></summary>

On a trusted private Wi-Fi network, start Vite with `npm run dev -- --host 0.0.0.0` instead of `npm run dev`. Use the same **Network** URL on all devices, including the device that creates the QR ticket. A localhost link on a phone points back to that phone.

| Time | Device | Demonstration |
| --- | --- | --- |
| 0:00 | iPad · Family assistance | Register two people needing wheelchair access and an 8:30 AM return. Keep the ticket visible. |
| 0:25 | MacBook · City Command | Find the new ticket in the registry. Inspect the hospital and nearby shelters on the map. |
| 0:50 | MacBook · Dispatch | While the family is waiting, assign an available volunteer to bring blankets. Observe the reserved inventory. |
| 1:15 | iPhone · Volunteer | Select that volunteer, accept the task and verify the ticket. Confirm delivery. |
| 1:45 | MacBook · City Command | Check that stock changed once and the family still needs a placement. |
| 2:00 | MacBook · Winter emergency | Simulate a cold wave, review feasible placements and compare emergency openings if capacity runs short. |
| 2:35 | MacBook · Morning recall | Inspect a placed family’s departure time. If the original family is waiting, show the reason and use another placed request. |

Allow a few seconds for other screens to refresh. Use fictional data throughout. Keep the access code and readable ticket keys out of public recordings.

</details>

<a id="architecture"></a>

## Architecture &nbsp; · &nbsp; One shared shift

```mermaid
flowchart TD
    UI["React + TypeScript · Five workspaces"]
    UI -->|Local demo| V["Vite proxy"]
    UI -.->|AWS target| G["API Gateway"]
    V --> H["Python HTTP server"]
    G --> L["Lambda · app.handler"]
    H --> A["Shared /api logic"]
    L --> A
    A --> E["City engine"]
    E --> P["Shelter planner"]
    E --> D["Volunteer dispatch"]
    A -->|Local| S[("SQLite")]
    A -.->|AWS target| T[("DynamoDB")]
    classDef night fill:#10283c,stroke:#779eba,color:#f6f8fa
    classDef gold fill:#392d20,stroke:#ffc578,color:#ffe0a6
    classDef mint fill:#0e3437,stroke:#70d6b5,color:#ddfff5
    class UI,V,G,H,L night
    class A,E gold
    class S,T,P,D mint
```

The local and AWS paths are alternative configurations. The [SAM template](template.yaml) describes the cloud backend. A deployed React frontend and a live AWS endpoint are unverified for this walkthrough.

**What happens when two devices act at once?** Each update carries the revision the operator saw. If another device has already changed the shift, the backend rejects the stale update with HTTP `409`. Refresh the shift, review the current assignment and retry only if the action still makes sense.

<details>
<summary><strong>Engineering notes and source guide</strong></summary>

| Area | Source | Responsibility |
| --- | --- | --- |
| Entry and navigation | [Shift](frontend/src/components/Shift.tsx) · [Portal hub](frontend/src/components/PortalHub.tsx) | Demo access, workspace selection, ticket links and refresh |
| City operations | [Map](frontend/src/components/CityMap.tsx) · [Simulator](frontend/src/components/CrisisSimulator.tsx) | Illustrative routes, demand and disruptions |
| API contract | [Client](frontend/src/api.ts) · [Types](frontend/src/types.ts) · [Server](app.py) | Requests, response shape and revision checks |
| Simulation | [Data](city_data.py) · [Engine](city_engine.py) · [Planner](city_planner.py) | Fictional geography, events, eligibility and recovery plans |
| Dispatch | [Volunteer engine](volunteer_engine.py) | Task ownership, resource reservations and completion |
| Infrastructure | [AWS SAM](template.yaml) · [Vite](frontend/vite.config.ts) | Cloud backend definition and local API routing |

The city client sends `POST /api` with `mode: "city"`. Local state is stored in `demo.sqlite`. The DynamoDB configuration uses conditional writes to guard the same revision boundary. Keeping the shift together makes conflicts easy to detect, though unrelated writes can also conflict. A larger deployment would need finer-grained transactions and explicit authorization.

</details>

## Verify the implementation

Run from the repository root after local setup.

```bash
.venv/bin/python test_city.py
.venv/bin/python test_volunteers.py
npm --prefix frontend run build
```

| Check | What to inspect |
| --- | --- |
| [City tests](test_city.py) | Capacity, cold-wave planning, closure scenarios and recovery under a budget |
| [Volunteer tests](test_volunteers.py) | Duplicate assignments, incorrect tickets, stock release, stale revisions and SQLite persistence |
| Frontend build | TypeScript contracts and production bundling |
| Manual walkthrough | One ticket remains consistent across screens as assistance and placement change independently |

### Scope and safeguards

All hospitals, shelters, volunteers, requests and weather events are fictional. Routes are illustrative. The shared PIN opens a demonstration shift. Workspace selection does not enforce staff permissions, and ticket verification alone cannot prove physical arrival. Use synthetic data only.

Before any field pilot, RAAT would need authenticated staff roles, restricted ticket access, verified facility data, explicit arrival records and a fallback for unreliable connectivity.

---

<div align="center">

**RAAT &nbsp; · &nbsp; रात**

*Keep the family together tonight. Get them back in time tomorrow.*

[Return to the opening scene](#one-night) &nbsp; · &nbsp; [Run the simulation](#run)

</div>
