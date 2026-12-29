#!/usr/bin/env python3
"""HadiMonitor Linux agent: anonymous aggregate CPU/RAM over HTTPS (stdlib only)."""
import argparse
import json
import os
import time
import urllib.request
import urllib.error
from urllib.parse import urlparse

def cpu_ticks():
    with open("/proc/stat", encoding="utf-8") as file:
        fields = [int(x) for x in file.readline().split()[1:9]]
    return sum(fields), fields[3] + fields[4]

def ram_percent():
    with open("/proc/meminfo", encoding="utf-8") as file:
        values = {line.split(":")[0]: int(line.split()[1]) for line in file if ":" in line}
    return round(100 * (1 - values["MemAvailable"] / values["MemTotal"]), 1)

def measure():
    total0, idle0 = cpu_ticks()
    time.sleep(1)
    total1, idle1 = cpu_ticks()
    delta = total1 - total0
    return {"cpu": round(100 * (1 - (idle1 - idle0) / delta), 1) if delta else 0,
            "ram": ram_percent()}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--once", action="store_true", help="send one reading then exit")
    args = parser.parse_args()
    url = os.environ.get("HADIMONITOR_URL", "https://monitor.hadihajali.de/api/metrics")
    token = os.environ.get("HADIMONITOR_AGENT_TOKEN", "")
    if urlparse(url).scheme != "https" or not urlparse(url).hostname or len(token) < 32:
        parser.error("Set an HTTPS HADIMONITOR_URL and HADIMONITOR_AGENT_TOKEN (32+ characters)")
    interval = max(30, int(os.environ.get("HADIMONITOR_INTERVAL", "60")))
    opener = urllib.request.build_opener(NoRedirect())
    while True:
        try:
            metrics = measure()
            request = urllib.request.Request(url, data=json.dumps(metrics).encode(),
                                            headers={"Content-Type": "application/json", "Authorization": "Bearer " + token},
                                            method="POST")
            with opener.open(request, timeout=10) as response:
                if response.status != 201:
                    raise RuntimeError("unexpected response")
            print("Sent anonymous CPU/RAM sample", flush=True)
        except (OSError, ValueError, RuntimeError) as error:
            print("Sample failed:", type(error).__name__, flush=True)
            if args.once:
                return 1
        if args.once:
            return 0
        time.sleep(interval)

if __name__ == "__main__":
    raise SystemExit(main())
