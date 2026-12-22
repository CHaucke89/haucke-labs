#!/usr/bin/env python3
"""Saves the drive viewer's API responses for the /drive-viewer demo. Run it with cloudypilot's Python environment."""
import argparse
import os
import time
from pathlib import Path

POLL_S = 1

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("logs", type=Path, help="folder of <drive>--<segment> folders; everything in it gets published")
parser.add_argument("--out", type=Path, default=Path(__file__).parent.parent / "static/drive-viewer/data")
args = parser.parse_args()

# cloudypilot reads this when it looks for drives, so it has to be set before the import
os.environ["LOG_ROOT"] = str(args.logs.resolve())

from flask import Flask  # noqa: E402
from openpilot.cloudypilot.system.drive_logs.web import drive_logs  # noqa: E402

app = Flask(__name__)
app.register_blueprint(drive_logs)
client = app.test_client()


def fetch(path: str):
  response = client.get(f"/drives/api/{path}")
  if response.status_code != 200:
    raise SystemExit(f"{path}: {response.status_code} {response.text}")
  return response


def save(name: str, response) -> None:
  path = args.out / name
  path.parent.mkdir(parents=True, exist_ok=True)
  path.write_text(response.text)
  print(f"{path} ({path.stat().st_size / 1024:.0f} KiB)")


for drive in fetch("drives").json["drives"]:
  # The first request starts the parser, and later ones report how far it got
  while (response := fetch(f"drives/{drive['id']}")).json["unread"]:
    if response.json["failed"]:
      raise SystemExit(f"{drive['id']}: the parser crashed")
    time.sleep(POLL_S)
  save(f"{drive['id']}/drive.json", response)
  for segment in response.json["segments"]:
    save(f"{drive['id']}/steering-{segment['n']}.json", fetch(f"drives/{drive['id']}/steering/{segment['n']}"))

# Saved last, once every drive has its counts
save("drives.json", fetch("drives"))
