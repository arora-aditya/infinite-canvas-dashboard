import json

import requests


def test_api():
    """Test the FastAPI backend API."""
    # Test the root endpoint
    try:
        response = requests.get("http://localhost:8000/")
        print(f"Root endpoint response: {response.json()}")
    except Exception as e:
        print(f"Error testing root endpoint: {e}")
        return False

    # Test the generate-widget endpoint
    try:
        payload = {
            "command": "Show me a clock in PST",
            "canvas_position": {"x": 0, "y": 0},
            "window_size": {"width": 1200, "height": 800},
        }

        response = requests.post("http://localhost:8000/generate-widget", json=payload)

        if response.status_code == 200:
            widget = response.json()
            print(f"Widget generated successfully: {json.dumps(widget, indent=2)}")
            return True
        else:
            print(f"Error generating widget: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"Error testing generate-widget endpoint: {e}")
        return False


if __name__ == "__main__":
    test_api()
