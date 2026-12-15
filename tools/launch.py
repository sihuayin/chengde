"""Serve only packaged public assets over the local loopback interface."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import sys,webbrowser,os
root=Path(__file__).resolve().parent/'scene'
if not (root/'index.html').is_file():
 raise SystemExit('请先解压完整的本地版压缩包，确保 scene 目录与启动器在一起。')
os.chdir(root)
class Local(SimpleHTTPRequestHandler):
 def send_head(self):
  path=urlsplit(self.path).path
  if self.headers.get('Host')!=f'127.0.0.1:{self.server.server_port}':
   self.send_error(403);return
  if path=='/': self.path='/index.html'
  p=Path(self.translate_path(self.path))
  if not p.is_file() or p.is_symlink() or p.resolve().parent!=root or p.suffix not in {'.json','.webp','.html','.js','.bin','.glb'}:
   self.send_error(404);return
  return super().send_head()
 def end_headers(self):
  self.send_header('Cross-Origin-Resource-Policy','same-origin')
  super().end_headers()
 def log_message(self,*args):pass
if __name__=='__main__':
 # Prefer the same origin so travel notes survive restarts.
 try:service=ThreadingHTTPServer(('127.0.0.1',8448),Local)
 except OSError:service=ThreadingHTTPServer(('127.0.0.1',0),Local)
 with service as server:
  url=f'http://127.0.0.1:{server.server_port}/'
  print('承德 · 山城行旅 V@VERSION@  |  浏览器打开 '+url,flush=True)
  print('请保持窗口打开。结束漫游后，按 Control + C 关闭本地服务。',flush=True)
  if '--no-open' not in sys.argv:webbrowser.open(url)
  try:server.serve_forever()
  except KeyboardInterrupt:pass
