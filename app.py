import json
import os
import secrets
import sqlite3
import sys

from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from engine import new, update, view, require

from city_engine import new_city

from volunteer_engine import (
    dispatch_update as update_city,
    dispatch_view as city_view,
)

from city_planner import emergency_options


ROOT = Path(__file__).parent
DB = ROOT / "demo.sqlite"

TABLE = os.getenv("RAAT_TABLE")
PIN = os.getenv("RAAT_PIN") or secrets.token_hex(4)


class Conflict(Exception):
    pass


def load(city=False):
    record_id = "city-v2" if city else "night"
    local_id = 2 if city else 1

    if TABLE:
        import boto3

        table = boto3.resource("dynamodb").Table(TABLE)

        item = table.get_item(
            Key={"id": record_id},
            ConsistentRead=True,
        ).get("Item")

        if item:
            return int(item["rev"]), json.loads(item["body"])

        return 0, None

    with sqlite3.connect(DB) as con:
        con.execute(
            """
            CREATE TABLE IF NOT EXISTS night (
                id INTEGER PRIMARY KEY,
                rev INTEGER,
                body TEXT
            )
            """
        )

        row = con.execute(
            "SELECT rev, body FROM night WHERE id=?",
            (local_id,),
        ).fetchone()

        if row:
            return row[0], json.loads(row[1])

        return 0, None


def save(rev, state, city=False):
    record_id = "city-v2" if city else "night"
    local_id = 2 if city else 1

    body = json.dumps(
        state,
        separators=(",", ":"),
        ensure_ascii=False,
    )

    if TABLE:
        import boto3
        from botocore.exceptions import ClientError

        table = boto3.resource("dynamodb").Table(TABLE)

        if rev == 0:
            args = {
                "ConditionExpression": "attribute_not_exists(id)"
            }

        else:
            args = {
                "ConditionExpression": "rev = :old",
                "ExpressionAttributeValues": {
                    ":old": rev
                },
            }

        try:
            table.put_item(
                Item={
                    "id": record_id,
                    "rev": rev + 1,
                    "body": body,
                },
                **args,
            )

        except ClientError as error:
            code = error.response["Error"]["Code"]

            if code == "ConditionalCheckFailedException":
                raise Conflict

            raise

    else:
        with sqlite3.connect(DB) as con:
            if rev:
                result = con.execute(
                    """
                    UPDATE night
                    SET rev = rev + 1, body = ?
                    WHERE id = ? AND rev = ?
                    """,
                    (body, local_id, rev),
                )

            else:
                result = con.execute(
                    """
                    INSERT OR IGNORE INTO night
                    (id, rev, body)
                    VALUES (?, 1, ?)
                    """,
                    (local_id, body),
                )

            if result.rowcount != 1:
                raise Conflict


def ticket(state, data):
    from reportlab.graphics.barcode.qrencoder import QRCode
    from urllib.parse import urlsplit

    origin = data.get("origin", "")

    require(
        isinstance(origin, str) and len(origin) < 120,
        "Invalid host."
    )

    url = urlsplit(origin)

    require(
        url.scheme in ("http", "https")
        and url.hostname
        and not (
            url.path
            or url.query
            or url.fragment
            or url.username
            or url.password
        ),
        "Invalid host."
    )

    family = next(
        (
            f for f in state["requests"]
            if f["id"] == data.get("id")
        ),
        None,
    )

    require(family is not None, "Unknown ticket.")

    qr = QRCode(8, 1)

    qr.addData(
        origin + "/#ticket=" + family["key"]
    )

    qr.make()

    return {
        "rows": [
            "".join("1" if value else "0" for value in row)
            for row in qr.modules
        ]
    }


def api(data):
    try:
        require(
            isinstance(data, dict),
            "Invalid request."
        )

        supplied_pin = data.get("pin", "")

        if not isinstance(supplied_pin, str):
            return 403, {
                "error": "Invalid demo access code."
            }

        if not secrets.compare_digest(
            supplied_pin.encode(),
            PIN.encode(),
        ):
            return 403, {
                "error": "Enter the correct demo access code."
            }

        mode = data.get("mode", "legacy")

        require(
            mode in ("legacy", "city"),
            "Invalid simulation mode."
        )

        city = mode == "city"

        rev, state = load(city)

        if not rev:
            state = new_city() if city else new()

            try:
                save(0, state, city)

            except Conflict:
                pass

            rev, state = load(city)

        op = data.get("op")

        if op == "ticket":
            return 200, ticket(state, data)

        if op == "emergency_options":
            require(
                city,
                "Emergency planning requires city mode."
            )

            if data.get("rev") != rev:
                raise Conflict

            result = emergency_options(state)

            return 200, {
                **result,
                "rev": rev,
            }

        created = None

        if op != "read":
            if (
                type(data.get("rev")) is not int
                or data["rev"] != rev
            ):
                raise Conflict

            if op in ("reset", "empty"):
                if city:
                    state = new_city(op == "reset")
                else:
                    state = new(op == "reset")

            elif city:
                created = update_city(state, data)

            else:
                created = update(state, data)

            result = city_view(state) if city else view(state)

            save(rev, state, city)
            rev += 1

        else:
            result = city_view(state) if city else view(state)

        return 200, {
            **result,
            "rev": rev,
            "created": created,
            "mode": mode,
        }

    except Conflict:
        return 409, {
            "error": (
                "Another device changed the shift. "
                "Refresh and try again."
            )
        }

    except (ValueError, TypeError, KeyError, IndexError) as error:
        return 400, {
            "error": str(error)
        }

    except Exception as error:
        print(
            "Backend error:",
            type(error).__name__,
            file=sys.stderr,
        )

        return 500, {
            "error": (
                "Unable to process this action. "
                "Please refresh and try again."
            )
        }


def route(method, path, body):
    if method == "GET" and path == "/":
        return (
            200,
            "text/html; charset=utf-8",
            (ROOT / "index.html").read_text(),
        )

    if method == "POST" and path == "/api":
        if len(body.encode("utf-8")) > 4096:
            return (
                413,
                "application/json",
                json.dumps({"error": "Request too large."}),
            )

        try:
            code, result = api(json.loads(body))

        except json.JSONDecodeError:
            code = 400
            result = {"error": "Invalid JSON."}

        return (
            code,
            "application/json",
            json.dumps(result),
        )

    return 404, "text/plain", "Not found"


def handler(event, context):
    method = event["requestContext"]["http"]["method"]
    path = event["rawPath"]
    body = event.get("body") or ""

    code, mime, response = route(method, path, body)

    return {
        "statusCode": code,
        "headers": {
            "content-type": mime,
            "cache-control": "no-store",
        },
        "body": response,
    }


class Local(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            length = int(
                self.headers.get("Content-Length", 0)
            )

            raw = self.rfile.read(
                min(4097, max(0, length))
            ).decode("utf-8")

            code, mime, body = route(
                self.command,
                self.path.split("?")[0],
                raw,
            )

        except (ValueError, UnicodeDecodeError):
            code = 400
            mime = "application/json"
            body = json.dumps({
                "error": "Invalid request."
            })

        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body.encode("utf-8"))

    do_POST = do_GET

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    bind = (
        "0.0.0.0"
        if "--lan" in sys.argv
        else "127.0.0.1"
    )

    print("\nRAAT — A Warmer Wait")
    print("Winter Response Backend")
    print("Open http://localhost:8080")
    print("Demo access code:", PIN, flush=True)

    ThreadingHTTPServer(
        (bind, 8080),
        Local,
    ).serve_forever()