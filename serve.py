# Local dev server for 1st Person Chess: like `python3 -m http.server 8765`, but big assets stay cached
# in the browser (no re-check on refresh), while the code (html/js) is always fresh.
import http.server, functools, os
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        p = self.path.split('?')[0]
        if p.startswith(('/vendor/', '/previews/')) and not p.startswith('/vendor/models/worlds/'):  # worlds are still being refitted: always fresh
            self.send_header('Cache-Control', 'public, max-age=604800, immutable')
        else:
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    def log_message(self, *a): pass
os.chdir(os.path.dirname(os.path.abspath(__file__)))
http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(H, directory='.')).serve_forever()
