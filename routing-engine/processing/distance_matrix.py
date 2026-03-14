from geopy.distance import geodesic


def build_distance_matrix(locations):
    matrix = []

    for origin in locations:
        row = []
        for destination in locations:
            dist_km = geodesic(origin, destination).km
            row.append(int(dist_km * 1000))  # meters
        matrix.append(row)

    return matrix