import subprocess
import sys
import time
import os

api_dir = r"C:\Users\amrit\OneDrive\Desktop\Project\warehouse-api"
ui_dir = r"C:\Users\amrit\OneDrive\Desktop\Project\warehouse-ui"
python_bin = os.path.join(api_dir, ".venv", "Scripts", "python.exe")

print("Starting Warehouse API on port 8000...")
api_proc = subprocess.Popen(
    [python_bin, "manage.py", "runserver", "0.0.0.0:8000"],
    cwd=api_dir
)

print("Starting Warehouse UI on port 3000...")
ui_proc = subprocess.Popen(
    ["node", "node_modules/vite/bin/vite.js", "--port", "3000", "--host", "0.0.0.0"],
    cwd=ui_dir
)

print("Both servers are now running!")
print("API: http://localhost:8000")
print("UI:  http://localhost:3000")

try:
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    print("Terminating servers...")
    api_proc.terminate()
    ui_proc.terminate()
