import http.server
import socketserver
import webbrowser
import os
import socket

os.chdir(os.path.dirname(os.path.abspath(__file__)))

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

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
        print("============================================================")
        print("   MINI SOCIEDADE 3D - SIMULADOR DE CIDADE (1.000 PESSOAS)")
        print("============================================================")
        print(f"  Servidor rodando em: {url}")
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
