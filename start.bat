@echo off
cd /d "%~dp0backend"
echo.
echo  ========================================
echo   Эврикон — http://127.0.0.1:8000/
echo   НЕ открывайте html-файлы напрямую!
echo  ========================================
echo.
if exist "..\.venv\Scripts\python.exe" (
    "..\.venv\Scripts\python.exe" manage.py runserver 8000
) else (
    python manage.py runserver 8000
)
