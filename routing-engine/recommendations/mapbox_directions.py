import os
from pathlib import Path

import requests
from dotenv import load_dotenv


env_path = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(env_path)

MAPBOX_ACCESS_TOKEN = os.getenv("MAPBOX_ACCESS_TOKEN")


def _validate_token():
    if not MAPBOX_ACCESS_TOKEN:
        return {"error": "MAPBOX_ACCESS_TOKEN is missing from .env"}
    return None


def _clean_stops_for_mapbox(stops: list[dict]) -> list[dict]:
    cleaned = []
    for stop in stops:
        lat = stop.get("latitude")
        lon = stop.get("longitude")
        if lat is None or lon is None:
            continue
        cleaned.append(stop)
    return cleaned


def get_mapbox_route(
    current_lat: float,
    current_lon: float,
    next_lat: float,
    next_lon: float,
) -> dict:
    """
    Get a traffic-aware route from current position to next stop using Mapbox.
    Good for next-leg navigation.
    """
    token_error = _validate_token()
    if token_error:
        return token_error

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


def get_mapbox_route_for_stops(stops: list[dict], traffic: bool = False) -> dict:
    """
    Get one full Mapbox road-following route through an ordered list of stops.

    Expected stop shape:
    {
        "location_name": "...",
        "latitude": ...,
        "longitude": ...
    }

    This is ideal for:
    - actual historical stop order
    - optimized future stop order
    """
    token_error = _validate_token()
    if token_error:
        return token_error

    cleaned_stops = _clean_stops_for_mapbox(stops)

    if len(cleaned_stops) < 2:
        return {"error": "At least two valid stops are required"}

    # Mapbox Directions supports a limited number of coordinates per request.
    # For your hackathon-sized route comparisons this should be enough.
    if len(cleaned_stops) > 25:
      return {"error": "Too many stops for a single Mapbox route request (max 25)"}

    profile = "driving-traffic" if traffic else "driving"

    coordinates = ";".join(
        f"{stop['longitude']},{stop['latitude']}" for stop in cleaned_stops
    )

    url = f"https://api.mapbox.com/directions/v5/mapbox/{profile}/{coordinates}"

    params = {
        "access_token": MAPBOX_ACCESS_TOKEN,
        "geometries": "geojson",
        "overview": "full",
        "steps": "false",
        "continue_straight": "true",
    }

    response = requests.get(url, params=params, timeout=30)

    if response.status_code != 200:
        return {
            "error": "Mapbox full-route request failed",
            "status_code": response.status_code,
            "details": response.text,
        }

    data = response.json()
    routes = data.get("routes", [])

    if not routes:
        return {"error": "No full route returned from Mapbox"}

    best_route = routes[0]

    return {
        "distance_m": best_route.get("distance"),
        "distance_km": round(best_route.get("distance", 0) / 1000, 2),
        "duration_s": best_route.get("duration"),
        "duration_min": round(best_route.get("duration", 0) / 60, 1),
        "geometry": best_route.get("geometry"),
        "waypoint_count": len(cleaned_stops),
    }