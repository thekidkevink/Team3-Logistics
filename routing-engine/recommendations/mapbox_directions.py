import os
import requests
from dotenv import load_dotenv
from pathlib import Path


env_path = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(env_path)

MAPBOX_ACCESS_TOKEN = os.getenv("MAPBOX_ACCESS_TOKEN")


def get_mapbox_route(current_lat: float, current_lon: float, next_lat: float, next_lon: float) -> dict:
    """
    Get a traffic-aware route from current position to next stop using Mapbox Directions API.
    Returns a simplified frontend-friendly structure.
    """
    if not MAPBOX_ACCESS_TOKEN:
        return {"error": "MAPBOX_ACCESS_TOKEN is missing from .env"}

    coordinates = f"{current_lon},{current_lat};{next_lon},{next_lat}"
    url = f"https://api.mapbox.com/directions/v5/mapbox/driving-traffic/{coordinates}"

    params = {
        "access_token": MAPBOX_ACCESS_TOKEN,
        "geometries": "geojson",
        "overview": "full",
        "steps": "true",
    }

    response = requests.get(url, params=params, timeout=20)

    if response.status_code != 200:
        return {
            "error": "Mapbox API request failed",
            "status_code": response.status_code,
            "details": response.text,
        }

    data = response.json()
    routes = data.get("routes", [])

    if not routes:
        return {"error": "No routes returned from Mapbox"}

    best_route = routes[0]
    legs = best_route.get("legs", [])

    instruction_preview = []
    for leg in legs:
        for step in leg.get("steps", [])[:5]:
            maneuver = step.get("maneuver", {})
            instruction = maneuver.get("instruction")
            if instruction:
                instruction_preview.append(instruction)

    return {
        "distance_m": best_route.get("distance"),
        "distance_km": round(best_route.get("distance", 0) / 1000, 2),
        "duration_s": best_route.get("duration"),
        "duration_min": round(best_route.get("duration", 0) / 60, 1),
        "geometry": best_route.get("geometry"),
        "instruction_preview": instruction_preview,
    }