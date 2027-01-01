from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,subprocess,sys,threading
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'dist' if (root/'dist/index.html').is_file() else root
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(folder),**kwargs)
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    os.environ['TAHTI_URL']='http://127.0.0.1:'+str(server.server_port)+'/'
    for name in ('branches','vault','next','grid','clear','dashboard','modes','themes','picker','now','periods','curves','guide','spread','today','navigation','instruments','rows','scrub','entry','time-unit','time-history','workspace','calculations','entry-editor'):
        subprocess.run([sys.executable,str(root/'testit'/(name+'.py')),*(sys.argv[1:] or ['320','390','1280','1440'])],check=True)
    server.shutdown()
