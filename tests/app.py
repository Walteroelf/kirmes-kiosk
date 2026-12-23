#!/usr/bin/env python3
"""App-Tests starten: python3 tests/app.py [teil ...]
Startet einen lokalen Server und Chrome ohne Fenster mit leerem Profil (die eigenen Daten bleiben unberührt).
Die Teile laufen gleichzeitig. Ergebnis: Liste, Rückgabewert 1 bei Fehlern."""
import http.server, os, shutil, subprocess, sys, tempfile, threading, time
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEILE = sys.argv[1:] or ['logik', 'bedienung', 'daten', 'offline', 'layout-quer', 'layout-querneu', 'layout-hoch', 'layout-handy'] + [f'spiel-{l}-{a}' for l in ('kirmes', 'baeckerei', 'spielwaren') for a in ('richtig', 'falsch')] + ['foto-datei', 'foto-kamera']
CHROME = next((c for c in ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', shutil.which('google-chrome'), shutil.which('chromium')] if c and os.path.exists(c)), None)
if not CHROME: sys.exit('Chrome nicht gefunden')
ergebnis = {}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=WURZEL, **k)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        m = getattr(self.server, 'modus', 'an')
        if m == 'langsam': time.sleep(25)
        if m == 'aus': return self.send_error(503)
        super().do_GET()
    def do_POST(self):
        if self.path.startswith('/netz'): self.server.modus = self.path.split('=')[-1]; self.send_response(204); return self.end_headers()
        t = self.path.split('teil=')[-1]; ergebnis[t] = self.rfile.read(int(self.headers['Content-Length'])).decode()
        self.send_response(204); self.end_headers()
class S(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass   # abgebrochene Abrufe beim Neuladen
def server():   # jeder Teil hat seinen eigenen Server (Teil „offline“ schaltet ihn ab)
    srv = S(('127.0.0.1', 0), H); srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv.server_address[1]
schlange, lauf, profile = list(TEILE), [], []
def starte(t):
    p = tempfile.mkdtemp(prefix='kk-test-')
    profile.append(p); lauf.append((t, subprocess.Popen([CHROME, '--headless=new', '--no-first-run', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=1200,900', f'--user-data-dir={p}', f'http://localhost:{server()}/tests/app.html?teil={t}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)))
ende = time.time() + 400
while len(ergebnis) < len(TEILE) and time.time() < ende:   # höchstens 5 gleichzeitig, die Foto-Teile (viel Rechenarbeit) allein
    for x in [x for x in lauf if x[0] in ergebnis]: x[1].terminate(); x[1].wait(); lauf.remove(x)
    while schlange and len(lauf) < 5 and (not lauf or not any(t.startswith('foto') for t in [schlange[0]] + [x[0] for x in lauf])): starte(schlange.pop(0))
    time.sleep(.2)
for t, pr in lauf: pr.terminate(); pr.wait()
for p in profile: shutil.rmtree(p, ignore_errors=True)
for t in TEILE: print(ergebnis.get(t, f'NEIN Teil {t}: kein Ergebnis (Zeit abgelaufen)'), '\n')
sys.exit(any(t not in ergebnis or ' 0 nicht ok' not in ergebnis[t] for t in TEILE))
