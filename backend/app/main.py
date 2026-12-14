import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .campusflow_db import init_db
from .routers.campusflow import router as campusflow_router
from .routers.auth_campusflow import router as auth_router

init_db()
app = FastAPI(title="CampusFlow API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174").split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(campusflow_router)
app.include_router(auth_router)

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "CampusFlow API"}
