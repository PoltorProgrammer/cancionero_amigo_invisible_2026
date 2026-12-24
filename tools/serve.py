"""Local preview: serves web/ and opens the browser. Drafts are included.

The song index is built on every request, so adding or removing a file only needs
a page reload. Set SONGBOOK_NO_BROWSER=1 to skip opening the browser.
"""
import os
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from songs import WEB, index_json


class Handler(SimpleHTTPRequestHandler):
    # Set explicitly: the Windows registry can map .js to the wrong type.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".css": "text/css", ".cho": "text/plain; charset=utf-8"}

    def do_GET(self):
        if self.path.split("?")[0] != "/songs/index.json":
            return super().do_GET()
        body = index_json(WEB / "songs", include_drafts=True).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    # On Windows, address reuse would let two servers share a port.
    allow_reuse_address = False


def main():
    for port in range(8000, 8020):
        try:
            server = Server(("127.0.0.1", port), partial(Handler, directory=str(WEB)))
            break
        except OSError:
            continue
    else:
        sys.exit("No free port between 8000 and 8019.")

    url = f"http://localhost:{port}/"
    print(f"Songbook running at {url}\nClose this window to stop it.", flush=True)
    if not os.environ.get("SONGBOOK_NO_BROWSER"):
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
