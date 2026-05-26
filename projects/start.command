#!/bin/bash
cd "$(dirname "$0")"
echo "========================================================="
echo "   LevelUp Focus - Запуск локального сервера"
echo "========================================================="
echo "Открываем браузер: http://localhost:8000"
echo "Для остановки сервера закройте это окно терминала."
echo "========================================================="

# Open browser in macOS
open "http://localhost:8000"

# Start built-in ruby web server
ruby -run -e httpd . -p 8000
