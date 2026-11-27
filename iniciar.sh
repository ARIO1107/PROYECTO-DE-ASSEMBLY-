#!/usr/bin/env bash
# Arranca BotMeter de una: entorno, dependencias, CSS y servidor.
# Lee la clave de YouTube (y la de Groq, si existe) desde .env. No la imprime.
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f .env ]]; then
  echo "No hay .env. Copia .env.example y pon YOUTUBE_API_KEY."
  exit 1
fi

if [[ ! -d .venv ]]; then
  python3 -m venv .venv
fi
# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install -q -r requirements.txt

if command -v npm >/dev/null 2>&1; then
  if [[ ! -d node_modules ]]; then
    npm install
  fi
  npm run build
else
  echo "npm no esta instalado. Se sirve el CSS que ya esta en static/."
fi

puerto_ocupado() {
  python -c "import socket,sys
s=socket.socket(); s.settimeout(0.2)
ocupado=s.connect_ex(('127.0.0.1', int(sys.argv[1])))==0
s.close(); sys.exit(0 if ocupado else 1)" "$1"
}

if [[ -z "${PORT:-}" ]]; then
  PORT=8000
  if puerto_ocupado "$PORT"; then
    echo "El puerto 8000 esta ocupado. Busco otro."
    PORT=8001
    while puerto_ocupado "$PORT"; do
      PORT=$((PORT + 1))
    done
  fi
fi
export PORT

python - << 'PY'
from app import settings
if (settings.youtube_api_key or "").strip():
    print("YouTube API: configurada")
else:
    print("YouTube API: sin clave. La app arranca en modo simulacion.")
if (settings.llm_api_key or "").strip():
    print("Asistente boti: configurado")
else:
    print("Asistente boti: sin clave de Groq. El analisis sigue funcionando.")
PY

echo "BotMeter en http://127.0.0.1:${PORT}"
exec python app.py
