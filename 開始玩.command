#!/bin/bash
cd "$(dirname "$0")"
PORT=4173
( sleep 1; open "http://127.0.0.1:$PORT/" ) &
echo "One Lamp 遊戲伺服器執行中，關掉這個視窗就會停止。"
PY=$(command -v python3 || echo /opt/homebrew/bin/python3)
exec "$PY" -m http.server $PORT --bind 127.0.0.1
