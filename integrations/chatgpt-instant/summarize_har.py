"""Summarize an authorized HAR locally without exporting request identifiers."""
import argparse
import json
from collections import Counter
from pathlib import Path

METHODS = {"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
TYPES = {"application/json", "text/html", "text/plain", "application/xml", "text/xml"}

def summarize(har):
    counts = Counter()
    for entry in har["log"]["entries"]:
        method = entry.get("request", {}).get("method")
        response = entry.get("response", {})
        status = response.get("status")
        mime = response.get("content", {}).get("mimeType", "")
        mime = mime.split(";")[0].strip().lower() if isinstance(mime, str) else ""
        counts[(method if isinstance(method, str) and method in METHODS else "OTHER",
                status if type(status) is int and 100 <= status <= 599 else 0,
                mime if mime in TYPES else "other")] += 1
    return [{"method": m, "status": s, "type": t, "count": n}
            for (m, s, t), n in sorted(counts.items())]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("har", type=Path)
    args = parser.parse_args()
    with args.har.open(encoding="utf-8") as file:
        print(json.dumps(summarize(json.load(file)), indent=2))

if __name__ == "__main__":
    main()
