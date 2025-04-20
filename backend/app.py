import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from logger import logger
from routes import widget_router

# Load environment variables
load_dotenv()
logger.info("Environment variables loaded")

# Initialize FastAPI app
app = FastAPI(title="Infinite Canvas Widget API")
logger.info("FastAPI app initialized")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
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
