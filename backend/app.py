import os

from dotenv import load_dotenv

load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from logger import logger
from routes import widget_router

# Load environment variables
logger.info("Environment variables loaded")

# Initialize FastAPI app
app = FastAPI(title="Infinite Canvas Widget API")
logger.info("FastAPI app initialized")

# Configure CORS from ALLOWED_ORIGINS (comma-separated), defaulting to local frontend
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
allowed_origins = [
    origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()
] or ["http://localhost:3000"]

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    logger.debug("Root endpoint accessed")
    return {"message": "Infinite Canvas Widget API"}


# Include the widget router
app.include_router(widget_router, prefix="/widgets", tags=["widgets"])

# This is important for uvicorn to find the app
if __name__ == "__main__":
    import uvicorn

    logger.info("Starting uvicorn server")
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
