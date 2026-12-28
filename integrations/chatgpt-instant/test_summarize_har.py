import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("summarize_har.py")

class CaptureTests(unittest.TestCase):
    def test_sensitive_fields_are_not_exported(self):
        entry = {
            "request": {"method": "GET", "url": "https://example.test/?token=PRIVATE_TOKEN", "headers": [{"name": "Authorization", "value": "PRIVATE_TOKEN"}]},
            "response": {"status": 200, "content": {"mimeType": "application/json", "text": "PRIVATE_BODY"}}
        }
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "capture.har"
            p.write_text(json.dumps({"log": {"entries": [entry, entry]}}))
            result = subprocess.run([sys.executable, str(SCRIPT), str(p)], capture_output=True, text=True, check=True)
            self.assertNotIn("PRIVATE", result.stdout)
            self.assertNotIn("example.test", result.stdout)
            self.assertIn("GET", result.stdout)
            self.assertIn("200", result.stdout)
            self.assertIn("application/json", result.stdout)
            self.assertIsNotNone(json.loads(result.stdout))

if __name__ == "__main__":
    unittest.main()
