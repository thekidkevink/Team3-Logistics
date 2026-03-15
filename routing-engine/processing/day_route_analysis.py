from __future__ import annotations
from recommendations.mapbox_directions import get_mapbox_route_for_stops

import os
from typing import Dict, List, Tuple

import pandas as pd
import requests

from processing.preprocess_logs import load_and_clean_file
from processing.distance_matrix import build_distance_matrix
from optimization.vrp_solver import solve_cvrp


DEPOT_NAME_KEYWORDS = [
    "new era office",
]

MAPBOX_ACCESS_TOKEN = os.getenv("MAPBOX_ACCESS_TOKEN") or os.getenv("VITE_MAPBOX_ACCESS_TOKEN")


def is_depot_name(name: str | None) -> bool:
    if not name:
        return False
    normalized = str(name).strip().lower()
    return any(keyword in normalized for keyword in DEPOT_NAME_KEYWORDS)


def safe_float(value):
    try:
        if pd.isna(value):
            return None
        return float(value)
    except Exception:
        return None


def row_to_stop(
    location_name: str,
    latitude,
    longitude,
    visit_time,
    leg_distance_km=None,
    kind: str = "stop",
):
    return {
        "location_name": location_name,
        "latitude": safe_float(latitude),
        "longitude": safe_float(longitude),
        "visit_time": visit_time.isoformat() if pd.notna(visit_time) else None,
        "leg_distance_km": round(float(leg_distance_km), 2) if pd.notna(leg_distance_km) else None,
        "kind": kind,
    }


def dedupe_consecutive_stops(stops: List[Dict]) -> List[Dict]:
    if not stops:
        return []

    cleaned = [stops[0]]
    for stop in stops[1:]:
        prev = cleaned[-1]
        same_name = stop["location_name"] == prev["location_name"]
        same_lat = stop["latitude"] == prev["latitude"]
        same_lon = stop["longitude"] == prev["longitude"]

        if same_name and same_lat and same_lon:
            continue
        cleaned.append(stop)

    return cleaned


def extract_available_days(df: pd.DataFrame) -> List[str]:
    if "route_day" not in df.columns:
        return []
    return (
        df["route_day"]
        .dropna()
        .astype(str)
        .sort_values()
        .unique()
        .tolist()
    )


def format_timedelta(td) -> str | None:
    if pd.isna(td):
        return None
    total_seconds = int(td.total_seconds())
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    seconds = total_seconds % 60
    return f"{hours:02}:{minutes:02}:{seconds:02}"


def build_actual_day_route(df: pd.DataFrame, day: str) -> Dict:
    day_df = df[df["route_day"] == day].copy()

    if day_df.empty:
        raise ValueError(f"No route data found for delivery day {day}")

    sort_cols = [col for col in ["start_time", "end_time"] if col in day_df.columns]
    if sort_cols:
        day_df = day_df.sort_values(sort_cols).reset_index(drop=True)

    actual_stops = []

    first_row = day_df.iloc[0]
    if pd.notna(first_row.get("start_location")) and pd.notna(first_row.get("start_latitude")):
        actual_stops.append(
            row_to_stop(
                location_name=first_row.get("start_location"),
                latitude=first_row.get("start_latitude"),
                longitude=first_row.get("start_longitude"),
                visit_time=first_row.get("start_time"),
                leg_distance_km=0,
                kind="depot" if is_depot_name(first_row.get("start_location")) else "stop",
            )
        )

    for _, row in day_df.iterrows():
        actual_stops.append(
            row_to_stop(
                location_name=row.get("end_location"),
                latitude=row.get("end_latitude"),
                longitude=row.get("end_longitude"),
                visit_time=row.get("end_time"),
                leg_distance_km=row.get("distance_km"),
                kind="depot" if is_depot_name(row.get("end_location")) else "stop",
            )
        )

    actual_stops = dedupe_consecutive_stops(actual_stops)

    total_distance_km = None
    if "total_distance_km" in day_df.columns and day_df["total_distance_km"].notna().any():
        total_distance_km = float(day_df["total_distance_km"].dropna().iloc[-1])
    elif "distance_km" in day_df.columns:
        total_distance_km = float(day_df["distance_km"].fillna(0).sum())

    delivery_stops = [
        stop for stop in actual_stops
        if not is_depot_name(stop["location_name"])
    ]

    start_time = None
    end_time = None
    if "start_time" in day_df.columns and day_df["start_time"].notna().any():
        start_time = day_df["start_time"].dropna().iloc[0].isoformat()
    if "end_time" in day_df.columns and day_df["end_time"].notna().any():
        end_time = day_df["end_time"].dropna().iloc[-1].isoformat()

    driver_name = None
    if "driver_name" in day_df.columns and day_df["driver_name"].notna().any():
        driver_name = str(day_df["driver_name"].dropna().iloc[0])

    vehicle_name = None
    if "vehicle_name" in day_df.columns and day_df["vehicle_name"].notna().any():
        vehicle_name = str(day_df["vehicle_name"].dropna().iloc[0])

    total_idle_time = None
    if "idle_time" in day_df.columns and day_df["idle_time"].notna().any():
        total_idle_time = format_timedelta(day_df["idle_time"].dropna().sum())

    return {
        "date": day,
        "driver_name": driver_name,
        "vehicle_name": vehicle_name,
        "start_time": start_time,
        "end_time": end_time,
        "distance_km": round(total_distance_km, 2) if total_distance_km is not None else None,
        "total_idle_time": total_idle_time,
        "stops": actual_stops,
        "delivery_stop_count": len(delivery_stops),
    }


def build_unique_delivery_points(actual_route: Dict) -> Tuple[Dict, List[Dict]]:
    all_stops = actual_route["stops"]
    depot_stop = None

    for stop in all_stops:
        if is_depot_name(stop["location_name"]):
            depot_stop = {
                "location_name": stop["location_name"],
                "latitude": stop["latitude"],
                "longitude": stop["longitude"],
                "demand": 0,
            }
            break

    if depot_stop is None:
        first = all_stops[0]
        depot_stop = {
            "location_name": first["location_name"] or "Depot",
            "latitude": first["latitude"],
            "longitude": first["longitude"],
            "demand": 0,
        }

    unique = {}
    for stop in all_stops:
        if is_depot_name(stop["location_name"]):
            continue

        key = (
            str(stop["location_name"]).strip().lower(),
            round(float(stop["latitude"]), 5) if stop["latitude"] is not None else None,
            round(float(stop["longitude"]), 5) if stop["longitude"] is not None else None,
        )

        if key not in unique:
            unique[key] = {
                "location_name": stop["location_name"],
                "latitude": stop["latitude"],
                "longitude": stop["longitude"],
                "demand": 1,
            }

    return depot_stop, list(unique.values())


def optimize_day_route(actual_route: Dict) -> Dict:
    depot, unique_stops = build_unique_delivery_points(actual_route)

    if not unique_stops:
        return {
            "distance_km": 0,
            "distance_m": 0,
            "stops": [depot, depot],
            "delivery_stop_count": 0,
        }

    nodes = [depot] + unique_stops
    locations = [(row["latitude"], row["longitude"]) for row in nodes]
    demands = [0] + [1] * len(unique_stops)
    vehicle_capacities = [len(unique_stops) + 5]

    distance_matrix = build_distance_matrix(locations)
    result = solve_cvrp(
        distance_matrix=distance_matrix,
        demands=demands,
        vehicle_capacities=vehicle_capacities,
        depot=0,
    )

    if result is None or not result["routes"]:
        raise ValueError("Could not optimize the selected day")

    best_route = result["routes"][0]
    optimized_stops = []
    for node_idx in best_route["route"]:
        node = nodes[node_idx]
        optimized_stops.append({
            "location_name": node["location_name"],
            "latitude": node["latitude"],
            "longitude": node["longitude"],
            "kind": "depot" if node_idx == 0 else "stop",
        })

    return {
        "distance_km": round(best_route["distance_m"] / 1000, 2),
        "distance_m": best_route["distance_m"],
        "stops": optimized_stops,
        "delivery_stop_count": len(unique_stops),
    }


def get_mapbox_route_for_stops(stops: List[Dict]) -> Dict | None:
    if not MAPBOX_ACCESS_TOKEN:
        return None

    valid_stops = [
        stop for stop in stops
        if stop.get("latitude") is not None and stop.get("longitude") is not None
    ]

    if len(valid_stops) < 2:
        return None

    coordinates = ";".join(
        f"{stop['longitude']},{stop['latitude']}" for stop in valid_stops
    )

    url = (
        f"https://api.mapbox.com/directions/v5/mapbox/driving/{coordinates}"
        f"?access_token={MAPBOX_ACCESS_TOKEN}"
        f"&geometries=geojson"
        f"&overview=full"
        f"&steps=false"
        f"&continue_straight=true"
    )

    response = requests.get(url, timeout=30)
    if not response.ok:
        return {
            "error": f"Mapbox request failed with status {response.status_code}"
        }

    payload = response.json()
    routes = payload.get("routes", [])
    if not routes:
        return {"error": "No Mapbox route returned"}

    route = routes[0]
    return {
        "distance_m": route["distance"],
        "distance_km": round(route["distance"] / 1000, 2),
        "duration_s": route["duration"],
        "duration_min": round(route["duration"] / 60, 1),
        "geometry": route["geometry"],
    }


def validate_stop_coverage(actual_route: Dict, optimized_route: Dict) -> Dict:
    actual_points = {
        (
            str(stop["location_name"]).strip().lower(),
            round(float(stop["latitude"]), 5),
            round(float(stop["longitude"]), 5),
        )
        for stop in actual_route["stops"]
        if not is_depot_name(stop["location_name"])
        and stop["latitude"] is not None
        and stop["longitude"] is not None
    }

    optimized_points = {
        (
            str(stop["location_name"]).strip().lower(),
            round(float(stop["latitude"]), 5),
            round(float(stop["longitude"]), 5),
        )
        for stop in optimized_route["stops"]
        if not is_depot_name(stop["location_name"])
        and stop["latitude"] is not None
        and stop["longitude"] is not None
    }

    missing = actual_points - optimized_points
    extra = optimized_points - actual_points

    return {
        "actual_unique_stop_count": len(actual_points),
        "optimized_unique_stop_count": len(optimized_points),
        "missing_stop_count": len(missing),
        "extra_stop_count": len(extra),
        "all_required_stops_preserved": len(missing) == 0,
    }


def generate_insights(actual_route: Dict, optimized_route: Dict, coverage: Dict) -> List[str]:
    insights = []

    actual_distance = actual_route.get("distance_km") or 0
    optimized_distance = optimized_route.get("distance_km") or 0
    saved = actual_distance - optimized_distance

    if saved > 0:
        percent = (saved / actual_distance * 100) if actual_distance else 0
        insights.append(
            f"Optimized order could reduce route distance by about {saved:.2f} km ({percent:.1f}%)."
        )

    actual_stop_names = [
        stop["location_name"]
        for stop in actual_route["stops"]
        if not is_depot_name(stop["location_name"])
    ]

    repeated_names = len(actual_stop_names) - len(set(actual_stop_names))
    if repeated_names > 0:
        insights.append(
            "The actual delivery run appears to revisit some locations, which may indicate backtracking."
        )

    if coverage["all_required_stops_preserved"]:
        insights.append(
            "The optimized route keeps the same required delivery points and only improves the visiting order."
        )

    insights.append(
        "Only records within the newspaper delivery window of 23:00 to 11:00 are included in this analysis."
    )

    return insights


def analyze_uploaded_route_sheet(file_path: str, day: str | None = None) -> Dict:
    df = load_and_clean_file(file_path)
    days = extract_available_days(df)

    if not days:
        raise ValueError(
            "No valid delivery-window trips were found in the uploaded route sheet."
        )

    selected_day = day or days[0]
    actual_route = build_actual_day_route(df, selected_day)
    optimized_route = optimize_day_route(actual_route)

    actual_mapbox = get_mapbox_route_for_stops(actual_route["stops"])
    optimized_mapbox = get_mapbox_route_for_stops(optimized_route["stops"])

    coverage = validate_stop_coverage(actual_route, optimized_route)

    actual_distance = actual_route.get("distance_km") or 0
    optimized_distance = optimized_route.get("distance_km") or 0
    distance_saved_km = round(actual_distance - optimized_distance, 2)
    percent_improvement = round(
        ((distance_saved_km / actual_distance) * 100) if actual_distance else 0,
        2,
    )

    return {
        "available_days": days,
        "selected_day": selected_day,
        "actual_route": actual_route,
        "optimized_route": optimized_route,
        "actual_route_mapbox": actual_mapbox,
        "optimized_route_mapbox": optimized_mapbox,
        "coverage": coverage,
        "comparison": {
            "actual_distance_km": round(actual_distance, 2),
            "optimized_distance_km": round(optimized_distance, 2),
            "distance_saved_km": distance_saved_km,
            "percent_improvement": percent_improvement,
        },
        "insights": generate_insights(actual_route, optimized_route, coverage),
    }