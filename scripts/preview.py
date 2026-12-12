"""Serve the public pages over loopback for responsive testing."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class PublicPages(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = (ROOT / unquote(urlsplit(self.path).path).lstrip('/')).resolve()
        if not path.is_relative_to(ROOT) or any(
            segment.startswith('.') or segment in {'scripts', 'workflows', 'admin.html', 'workspace'}
            for segment in path.relative_to(ROOT).parts
        ):
            self.send_error(404)
            return
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8512)
    with ThreadingHTTPServer(('127.0.0.1', parser.parse_args().port), PublicPages) as server:
        print(f'Preview at http://127.0.0.1:{server.server_port}/', flush=True)
        server.serve_forever()
