#!/bin/bash

# Make sure we're in the backend directory
cd "$(dirname "$0")"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Virtual environment not found. Running setup first..."
    ./setup.sh
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Run the server
echo "Starting the backend server..."
python3 -m uvicorn app:app --reload --host 0.0.0.0 --port 8000 