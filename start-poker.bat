@echo off
title Party Poker Server
cd /d "%~dp0"
echo Starting Party Poker Server...
node server/index.js
pause
