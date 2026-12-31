"""Manage a dedicated demo number on Sarvam Voice Agents. Defaults to a local preview."""
import argparse
import json
import os
import re
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

NAME = "SRU Buddy Demo"
BASE = "https://apps.sarvam.ai/api/app-authoring/v1/orgs/{}/workspaces/{}/deployments"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def setting(name, pattern=r"[A-Za-z0-9_][A-Za-z0-9_.-]*"):
    value = os.getenv(name, "")
    if not re.fullmatch(pattern, value):
        raise SystemExit(f"Missing or invalid {name}. Check your local .env.")
    return value


def api(url, method="GET", payload=None):
    headers = {"X-API-Key": setting("SARVAM_VOICE_API_KEY", r"\S+"), "Content-Type": "application/json"}
    data = json.dumps(payload).encode() if payload is not None else None
    req = Request(url, data=data, headers=headers, method=method)
    try:
        with build_opener(NoRedirect).open(req, timeout=25) as response:
            return json.load(response)
    except HTTPError as error:
        raise SystemExit(f"Sarvam returned HTTP {error.code}. Check Voice Agents → Inbounds.") from None
    except (URLError, TimeoutError, OSError, ValueError):
        raise SystemExit("No confirmed response. Check Inbounds before trying again.") from None


def matching_deployment(url, number, app):
    offset = 0
    while True:
        result = api(f"{url}?limit=100&offset={offset}")
        for item in result["items"]:
            if number in (item.get("phone_numbers") or []):
                if (item.get("app_id") != app or item.get("name") != NAME or
                        item["phone_numbers"] != [number]):
                    raise SystemExit("Number already assigned. No changes made.")
                return item
        offset += len(result["items"])
        if offset >= result["total"]:
            return None
        if not result["items"]:
            raise SystemExit("Incomplete number lookup. No changes made.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", nargs="?", default="preview",
                        choices=["preview", "status", "activate", "pause"])
    args = parser.parse_args()
    env_file = Path(__file__).with_name(".env")
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            name, sep, value = line.partition("=")
            if sep and name.startswith("SARVAM_"):
                os.environ.setdefault(name, value.strip())

    number = setting("SARVAM_DEMO_NUMBER", r"\+91[0-9]{10}")
    app = setting("SARVAM_APP_ID")
    version = int(setting("SARVAM_APP_VERSION", r"[1-9][0-9]*"))
    config = {
        "name": NAME, "app_id": app, "app_version": version,
        "connection_configs": [{"connection_id": setting("SARVAM_CONNECTION_ID"),
                                "phone_numbers": [number]}],
        "inbound_config": {"timezone": "Asia/Kolkata", "start_time": "00:00", "end_time": "23:59",
                           "allowed_days": ["Monday", "Tuesday", "Wednesday", "Thursday",
                                            "Friday", "Saturday", "Sunday"]},
    }
    if args.action == "preview":
        print(f"Preview only: {NAME}, version {version}, phone ending {number[-4:]}, daily 00:00–23:59 IST.")
        return
    url = BASE.format(setting("SARVAM_ORG_ID"), setting("SARVAM_WORKSPACE_ID"))
    item = matching_deployment(url, number, app)
    if args.action == "activate":
        if item and item.get("app_version") != version:
            raise SystemExit("The assigned version differs. Review Inbounds before making changes.")
        if not item or item["status"] == "paused":
            hours = "Existing schedule" if item else "Daily 00:00–23:59 IST"
            print(f"Activate paid inbound calls on the demo line ending {number[-4:]}? {hours}.")
            if input("Type ACTIVATE to proceed: ") != "ACTIVATE":
                raise SystemExit("Cancelled. No changes made.")
            if item:
                api(f"{url}/{item['deployment_id']}/status", "PUT", {"action": "resume"})
            else:
                api(url, "POST", config)
    elif args.action == "pause" and item and item["status"] == "active":
        api(f"{url}/{item['deployment_id']}/status", "PUT", {"action": "pause"})
    if args.action != "status":
        item = matching_deployment(url, number, app)
    if not item:
        raise SystemExit("No matching deployment. Check Voice Agents → Inbounds.")
    print(f"Demo ending {number[-4:]}: {item['status']}, version {item['app_version']}.")
    wanted = {"activate": "active", "pause": "paused"}.get(args.action)
    if wanted and item["status"] != wanted:
        raise SystemExit("Requested state unconfirmed. Check Inbounds.")


if __name__ == "__main__":
    main()
