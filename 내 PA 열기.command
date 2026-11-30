#!/bin/bash
# 맥용 내 PA 열기 (더블클릭). 처음 한 번은 터미널에서: chmod +x "내 PA 열기.command"
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "node 가 없어요. https://nodejs.org 에서 설치한 뒤 다시 실행하세요."; read -r; exit 1; }
open http://127.0.0.1:8945
node tools/serve-local.mjs 8945
