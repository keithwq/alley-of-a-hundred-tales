@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在拉起本机 Chrome 自动发布《Alley of a Hundred Tales · 水巷百事》到 itch.io ...
node tools\publish-itch-local.mjs
pause
