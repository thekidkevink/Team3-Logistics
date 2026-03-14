from processing.preprocess_logs import load_all_logs
from processing.extract_stops import extract_candidate_stops
from processing.distance_matrix import build_distance_matrix
from optimization.vrp_solver import solve_cvrp
from analytics.baseline_comparison import compare_baseline_vs_optimized
from recommendations.mapbox_directions import get_mapbox_route

import json
from pathlib import Path


def main():
    file_paths = [
        "routing-engine/data/N148-893W(edited).xlsx",
        "routing-engine/data/N164-523W(edited).xlsx",
        "routing-engine/data/N230-358W(edited).xlsx",
    ]

    logs_df = load_all_logs(file_paths)
    stops_df = extract_candidate_stops(logs_df)

    # Demand proxy based on stop frequency
    stops_df["demand"] = (
        (stops_df["stop_count"] / 2)
        .round()
        .clip(lower=1, upper=5)
        .astype(int)
    )

    # Keep top delivery points for MVP
    top_stops_df = stops_df.head(12).copy()

    depot = {
        "location_name": "New Era Office",
        "latitude": -22.5752,
        "longitude": 17.0784,
        "stop_count": 0,
        "avg_distance_km": 0,
        "avg_speed": 0,
        "demand": 0,
    }

    top_stops = [depot] + top_stops_df.to_dict(orient="records")

    locations = [(row["latitude"], row["longitude"]) for row in top_stops]
    demands = [row["demand"] for row in top_stops]

    distance_matrix = build_distance_matrix(locations)

    # Simple hackathon capacities
    vehicle_capacities = [30, 30, 30]

    result = solve_cvrp(
        distance_matrix=distance_matrix,
        demands=demands,
        vehicle_capacities=vehicle_capacities,
        depot=0,
    )

    if result is None:
        print("No solution found.")
        return

    comparison = compare_baseline_vs_optimized(distance_matrix, result)

    print("=== DRIVER / TRUCK ASSIGNMENTS ===")
    active_routes = []

    for route_info in result["routes"]:
        if len(route_info["route"]) <= 2:
            continue

        active_routes.append(route_info)

        route_names = [top_stops[node]["location_name"] for node in route_info["route"]]
        print(f"\nTruck {route_info['vehicle_id'] + 1}")
        print(" -> ".join(route_names))
        print(f"Load: {route_info['load']}")
        print(f"Distance: {route_info['distance_m']} meters")

    total_assigned_stops = sum(len(route["route"]) - 2 for route in active_routes)

    print("\n=== PERFORMANCE SUMMARY ===")
    print(f"Baseline Distance: {comparison['baseline_distance_m']} meters")
    print(f"Optimized Distance: {comparison['optimized_distance_m']} meters")
    print(f"Distance Saved: {comparison['distance_saved_m']} meters")
    print(f"Improvement: {comparison['percent_improvement']}%")

    print(f"\nTotal Distance: {result['total_distance_m']} meters")
    print(f"Active Trucks: {len(active_routes)}")
    print(f"Total Assigned Stops: {total_assigned_stops}")

    output = {
        "summary": {
            "total_distance_m": result["total_distance_m"],
            "active_trucks": len(active_routes),
            "total_assigned_stops": total_assigned_stops,
            "baseline_distance_m": comparison["baseline_distance_m"],
            "optimized_distance_m": comparison["optimized_distance_m"],
            "distance_saved_m": comparison["distance_saved_m"],
            "percent_improvement": comparison["percent_improvement"],
        },
        "routes": [],
    }
    

    for route_info in active_routes:
        route_stops = []

        for node in route_info["route"]:
            route_stops.append({
                "location_name": top_stops[node]["location_name"],
                "latitude": top_stops[node]["latitude"],
                "longitude": top_stops[node]["longitude"],
                "demand": top_stops[node]["demand"],
            })

        output["routes"].append({
            "truck_id": route_info["vehicle_id"] + 1,
            "load": route_info["load"],
            "distance_m": route_info["distance_m"],
            "stops": route_stops,
        })

    output_dir = Path("routing-engine/output")
    output_dir.mkdir(parents=True, exist_ok=True)

        # Default empty layer-2 section
    output["next_leg_navigation"] = None

    # Example Layer 2 test:
    # Get a traffic-aware route for the first active truck,
    # from its current stop (depot) to its next stop.
    if active_routes:
        first_route = active_routes[0]

        if len(first_route["route"]) > 2:
            current_node = first_route["route"][0]
            next_node = first_route["route"][1]

            current_stop = top_stops[current_node]
            next_stop = top_stops[next_node]

            mapbox_result = get_mapbox_route(
                current_lat=current_stop["latitude"],
                current_lon=current_stop["longitude"],
                next_lat=next_stop["latitude"],
                next_lon=next_stop["longitude"],
            )

            print("\n=== MAPBOX NEXT-LEG TEST ===")
            print(f"From: {current_stop['location_name']}")
            print(f"To: {next_stop['location_name']}")

            if "error" in mapbox_result:
                print("Mapbox Error:", mapbox_result["error"])
                output["next_leg_navigation"] = {
                    "truck_id": first_route["vehicle_id"] + 1,
                    "error": mapbox_result["error"],
                }
            else:
                print(f"Distance: {mapbox_result['distance_km']} km")
                print(f"Estimated Time: {mapbox_result['duration_min']} minutes")
                print("Instruction Preview:")
                for instruction in mapbox_result["instruction_preview"]:
                    print(f" - {instruction}")

                output["next_leg_navigation"] = {
                    "truck_id": first_route["vehicle_id"] + 1,
                    "from": {
                        "location_name": current_stop["location_name"],
                        "latitude": current_stop["latitude"],
                        "longitude": current_stop["longitude"],
                    },
                    "to": {
                        "location_name": next_stop["location_name"],
                        "latitude": next_stop["latitude"],
                        "longitude": next_stop["longitude"],
                    },
                    "distance_m": mapbox_result["distance_m"],
                    "distance_km": mapbox_result["distance_km"],
                    "duration_s": mapbox_result["duration_s"],
                    "duration_min": mapbox_result["duration_min"],
                    "instruction_preview": mapbox_result["instruction_preview"],
                    "geometry": mapbox_result["geometry"],
                }

    with open(output_dir / "routes.json", "w", encoding="utf-8") as file:
        json.dump(output, file, indent=2)

    print("\nSaved JSON output to routing-engine/output/routes.json")


if __name__ == "__main__":
    main()