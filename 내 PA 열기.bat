@echo off
chcp 65001 >nul
title 내 PA Manager (닫지 마세요)
cd /d "%~dp0"
start "" http://127.0.0.1:8945
node tools\serve-local.mjs 8945
pause
