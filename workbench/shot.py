# keeps the pictures the test pages send: POST /name.png -> shots/name.png, on this machine only
import http.server,re
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(s):
        name=s.path.strip('/'); n=int(s.headers['content-length']); ok=re.fullmatch(r'[a-z0-9_.-]+\.(png|jpg)',name) and n<6e7
        if ok: open('shots/'+name,'wb').write(s.rfile.read(n)); print(name,n,flush=True)
        s.send_response(204 if ok else 400); s.send_header('Access-Control-Allow-Origin','http://localhost:8765'); s.end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8767),H).serve_forever()
