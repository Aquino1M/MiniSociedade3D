import http.server
import socketserver
import webbrowser
import os
import socket
import json
import logging
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE_DIR)

LOG_DIR = os.path.join(BASE_DIR, "logs")
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE = os.path.join(LOG_DIR, "minisociedade.log")

logger = logging.getLogger("minisociedade")
logger.setLevel(logging.INFO)
if not logger.handlers:
    fh = logging.FileHandler(LOG_FILE, encoding="utf-8")
    fh.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(message)s"))
    logger.addHandler(fh)

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        logger.info("HTTP %s - %s", self.address_string(), format % args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/log":
            self.send_response(404)
            self.end_headers()
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 65536)).decode("utf-8", errors="replace")
            data = json.loads(raw) if raw else {}
            level = str(data.get("level", "INFO")).upper()
            msg = str(data.get("message", ""))
            details = data.get("details")
            line = f"[CLIENT] {msg}" + (f" | {json.dumps(details, ensure_ascii=False)}" if details else "")
            if level == "ERROR":
                logger.error(line)
                print(f"[ERRO CLIENTE] {msg}")
            elif level == "WARN":
                logger.warning(line)
            else:
                logger.info(line)
            self.send_response(204)
            self.end_headers()
        except Exception as exc:
            logger.error("Falha ao gravar log do cliente: %s", exc)
            self.send_response(400)
            self.end_headers()

def find_free_port(start_port=8765):
    for port in range(start_port, start_port + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return 0

def main():
    port = find_free_port(8765)
    url = f"http://127.0.0.1:{port}/index.html"
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", port), QuietHandler) as httpd:
        logger.info("Servidor iniciado em %s", url)
        print("============================================================")
        print("   MINI SOCIEDADE 3D - SIMULADOR DE CIDADE (1.000 PESSOAS)")
        print("============================================================")
        print(f"  Servidor rodando em: {url}")
        print(f"  Logs salvos em: {LOG_FILE}")
        print("  Abrindo no seu navegador automaticamente...")
        print("  (Deixe esta janela aberta enquanto usa o simulador)")
        print("  Pressione CTRL+C para encerrar.")
        print("============================================================")
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nEncerrando servidor... Ate logo!")

if __name__ == "__main__":
    main()
