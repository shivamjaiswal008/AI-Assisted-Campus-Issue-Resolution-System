"""Start with:  uvicorn app.main:app --reload"""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .database import Base, engine
from .routers import admin, auth, complaints


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)  # creates missing tables
    yield


app = FastAPI(title="Campus Issue Resolution API", version="1.0.0", lifespan=lifespan)
for module in (auth, complaints, admin):
    app.include_router(module.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
