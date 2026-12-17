# RAAT · A warmer wait
Winter Hacks • local prototype for simulated overnight shelter coordination. Use fictional data only. No clinical prioritisation, hospital connection or actual bed reservations.

## Start on macOS
Use Python 3.10+ and a terminal in the extracted RAAT folder. Run `bash run.command`. The first run needs internet for ReportLab (QR generation). Open http://localhost:8080 and enter the random code shown in the terminal. Stop with Control-C. The demo state persists in demo.sqlite. Use the demo controls to reset.

For devices on a trusted private Wi-Fi, run `bash run.command --lan` instead. Allow local network access. Find the Mac's Wi-Fi IP in System Settings → Wi-Fi → Details → TCP/IP. Open http://YOUR-MAC-IP:8080 on all devices including the Mac so QR links are reachable. Enter the same code on each. Plain HTTP is only for a private rehearsal. Anyone with the code can see and change the entire simulation. Do not share a public endpoint or enter patient data.

## Rehearse
1. On Coordination, load the sample under Return timing and demo controls. Seven beds, eight people. Confirm placements. R-102 gets the only accessible room. R-104 stays on the assistance list.
2. Close Asha. R-102 needs help. Use Ticket to show or print its QR. Scan using the volunteer phone's normal Camera app and open the link. Alternatively type the ticket code on Volunteer. Confirm blanket delivery. The family stays on the waitlist.
3. Reopen Asha and confirm placements. Move R-102's reporting time 30 minutes earlier. The suggested departure moves from 07:25 to 06:55 IST. Scan again to confirm return. A second return is refused. Views refresh every three seconds while open.
4. For new requests select Kiosk. Choose group size, accessibility and reporting time. Each ticket represents one group. No printer needed. Reload the sample before recording.

## Implementation
Single responsive HTML/JavaScript client, Python service and SQLite on the Mac. GET / serves the app. POST /api uses JSON with pin, op and rev for mutations. Operations include read, register, ticket, apply, toggle, blanket, earlier, return, reserve (API only), reset and empty. The QR holds a random key in the URL fragment. It is a lookup token, not identity verification.
A shift contains a revision, shelters (capacity, wheelchair access, walk minutes, open flag) and groups (ticket, party size, access need, reporting time, placement, blanket and return status). All writes check the expected revision. A stale writer receives HTTP 409. SQLite and DynamoDB use one conditional write per shift. This is a small demo, limited to 50 groups and three small shelters.
The dynamic program considers each pending group and remaining capacities. It maximises people placed, breaks ties by registration order and then minimises aggregate walking minutes. Existing placements stay fixed unless a site closes or a party returns. This can disadvantage large groups and is not a validated fairness policy. A coordinator approves proposals. Departure is a fixed buffer calculation, not a queue prediction. The first-fit baseline processes arrivals in order, taking the first compatible shelter in listed order.

## Tests
Run `.venv/bin/python test_raat.py -v` and `.venv/bin/python benchmark.py`. Benchmark uses 500 independent synthetic batches of six groups each, 1–3 people uniformly, 25% probability of requiring wheelchair access, seven beds per batch. Seed 17. Counts are simulated placements. No field results.

## AWS path (untested)
template.yaml maps API Gateway HTTP API to Lambda and a single DynamoDB table. With SAM CLI, credentials, Docker and an AWS test account, build from a clean copy containing only app.py, engine.py, index.html, requirements.txt and template.yaml. Never package local databases, environments or credentials. Run `sam build --use-container` and `sam deploy --guided`. Supply a random DemoCode of at least 12 characters, avoid saving it in source control. The URL output is internet reachable and can incur charges. Use only disposable simulated data. Use sam delete for cleanup. Check CloudWatch and DynamoDB and repeat the race test against the deployed service before claiming AWS execution.

No automatic watch push, speech recognition, SMS, live queue integration or separate access roles yet. Web and Apple device testing are pending. No individual medical information is needed.
AI assistance: OpenAI ChatGPT/Codex for design, implementation and tests. QR encoder from ReportLab (BSD license, https://pypi.org/project/reportlab/). Review code, verify results and disclose AI assistance in the submission.
