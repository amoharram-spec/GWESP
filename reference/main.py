from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os
import database

app = FastAPI()

# Initialize DB on startup
database.init_db()

# We will mount the frontend folder to serve our HTML, CSS, and JS files natively!
frontend_path = os.path.join(os.path.dirname(__file__), "frontend")
if not os.path.exists(frontend_path):
    os.makedirs(frontend_path)

# Serve static files like CSS and JS directly from the /static URL
app.mount("/static", StaticFiles(directory=frontend_path), name="static")

@app.get("/")
def serve_home():
    # This serves our main index.html when we visit the root URL
    return FileResponse(os.path.join(frontend_path, "index.html"))

@app.get("/api/health")
def api_health():
    # A simple Python API endpoint to test our backend connection
    return {"status": "ok", "message": "Backend is running!"}

@app.get("/api/questions")
def get_questions():
    return {"questions": database.get_all_questions()}

@app.post("/api/questions")
async def create_question(req: Request):
    data = await req.json()
    database.add_question(data)
    return {"status": "success"}

@app.delete("/api/questions/{q_id}")
def delete_question(q_id: int):
    database.delete_question(q_id)
    return {"status": "success"}

import json

@app.post("/api/login")
async def login(req: Request):
    data = await req.json()
    username = data.get("username") # In our case, this is their email!
    password = data.get("password")
    role = database.authenticate_user(username, password)
    if role:
        return {"status": "success", "role": role}
    return {"status": "error", "message": "Invalid email or password"}

@app.post("/api/register")
async def register(req: Request):
    data = await req.json()
    username = data.get("username")
    password = data.get("password")
    # Store email as lowercase for consistency
    success = database.register_user(username.lower(), password, "student")
    if success:
        return {"status": "success"}
    return {"status": "error", "message": "Email already exists"}

@app.post("/api/submit")
async def submit_application(req: Request):
    data = await req.json()
    # Attempt to extract 'Full Legal Name' and 'GWID' or fallback
    name = data.get("Full Legal Name", "Unknown")
    gwid = data.get("GWID", "Unknown")
    database.save_submission(name, gwid, json.dumps(data))
    return {"status": "success", "message": "Application submitted successfully"}
