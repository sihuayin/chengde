from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import re, shutil
Path('frames').mkdir(exist_ok=True)
class Serve(SimpleHTTPRequestHandler):
 def do_GET(self):
  match=re.fullmatch('/ready148[?]n=([0-9]{1,5})',self.path)
  if match:
   n=int(match.group(1))
   hold=n>=40 and (Path('frames')/('f%05d.jpg'%(n-40))).is_file() and n-40!=1020
   self.send_response(429 if hold or shutil.disk_usage(".").free<150*1024**2 else 204);self.end_headers();return
  super().do_GET()
 def do_POST(self):
  if re.fullmatch('/metrics/v[0-9]{2,3}',self.path) and self.headers.get('Origin')=='http://127.0.0.1:8948':
   Path(self.path.split('/')[-1]+'.json').write_bytes(self.rfile.read(min(100000,int(self.headers['Content-Length']))))
   self.send_response(204);self.end_headers();return
  if self.path=="/check-routes"  and self.headers.get("Origin")=="http://127.0.0.1:8948":
   Path("paths-test.json").write_bytes(self.rfile.read(min(20000000,int(self.headers["Content-Length"]))))
   self.send_response(204);self.end_headers();return
  if not re.fullmatch('/frames/[a-zA-Z0-9_-]{1,32}\\.(jpg|png)',self.path) or self.headers.get('Origin')!='http://127.0.0.1:8948':
   self.send_error(400);return
  b=self.rfile.read(int(self.headers['Content-Length']))
  if len(b)>10000000 or not b.startswith((b'\xff\xd8',b'\x89PNG')):self.send_error(400);return
  p=Path('.'+self.path);tmp=p.with_suffix('.partial');tmp.write_bytes(b);tmp.replace(p)
  self.send_response(204);self.end_headers()
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*a):pass
ThreadingHTTPServer(('127.0.0.1',8948),Serve).serve_forever()
