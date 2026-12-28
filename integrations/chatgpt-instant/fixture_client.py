"""Client for the controlled products API contract observed by Playwright."""
import json
from urllib.request import urlopen

def products(base_url):
    with urlopen(base_url.rstrip("/") + "/api/products", timeout=5) as response:
        data = json.load(response)
    if not isinstance(data, list):
        raise ValueError("Expected a product list")
    return data

if __name__ == "__main__":
    import threading
    from http.server import BaseHTTPRequestHandler, HTTPServer
    class Fixture(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path != "/api/products":
                self.send_error(404)
                return
            body = b'[{"id":1,"price":42}]'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
    with HTTPServer(("127.0.0.1", 0), Fixture) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            assert products("http://127.0.0.1:" + str(server.server_port)) == [{"id":1,"price":42}]
            print("Generated fixture client passed")
        finally:
            server.shutdown()
            thread.join()
