from typing import List, Dict


def calculate_route_distance(route_indices: List[int], distance_matrix: List[List[int]]) -> int:
    """
    Calculate total distance for a given route using the distance matrix.
    Route example: [0, 3, 2, 5, 0]
    Returns distance in meters.
    """
    total_distance = 0

    for i in range(len(route_indices) - 1):
        from_node = route_indices[i]
        to_node = route_indices[i + 1]
        total_distance += distance_matrix[from_node][to_node]

    return total_distance


def build_baseline_route(num_locations: int) -> List[int]:
    """
    Build a simple baseline route:
    depot -> 1 -> 2 -> 3 -> ... -> last_stop -> depot

    Assumes depot is index 0.
    """
    if num_locations < 2:
        return [0, 0]

    return [0] + list(range(1, num_locations)) + [0]


def calculate_optimized_total_distance(routes: List[Dict]) -> int:
    """
    Sum total distance across optimized vehicle routes.
    """
    return sum(route["distance_m"] for route in routes)


def compare_baseline_vs_optimized(distance_matrix: List[List[int]], optimized_result: Dict) -> Dict:
    """
    Compare baseline route distance against optimized total distance.
    Returns summary metrics.
    """
    num_locations = len(distance_matrix)

    baseline_route = build_baseline_route(num_locations)
    baseline_distance_m = calculate_route_distance(baseline_route, distance_matrix)

    optimized_distance_m = calculate_optimized_total_distance(optimized_result["routes"])

    distance_saved_m = baseline_distance_m - optimized_distance_m

    percent_improvement = 0
    if baseline_distance_m > 0:
        percent_improvement = (distance_saved_m / baseline_distance_m) * 100

    return {
        "baseline_route": baseline_route,
        "baseline_distance_m": baseline_distance_m,
        "optimized_distance_m": optimized_distance_m,
        "distance_saved_m": distance_saved_m,
        "percent_improvement": round(percent_improvement, 2),
    }