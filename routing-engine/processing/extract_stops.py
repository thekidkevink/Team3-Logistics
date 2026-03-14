import pandas as pd


def extract_candidate_stops(df: pd.DataFrame, min_distance_km: float = 0.2) -> pd.DataFrame:
    working = df.copy()

    if "distance_km" in working.columns:
        working = working[working["distance_km"].fillna(0) >= min_distance_km].copy()

    working = working.dropna(
        subset=["end_location", "end_latitude", "end_longitude"]
    ).copy()

    # Remove depot-like rows
    working = working[
        ~working["end_location"]
        .fillna("")
        .str.lower()
        .str.contains("new era office", regex=False)
    ].copy()

    working["lat_round"] = working["end_latitude"].round(4)
    working["lon_round"] = working["end_longitude"].round(4)

    grouped = (
        working.groupby(["end_location", "lat_round", "lon_round"], as_index=False)
        .size()
        .rename(columns={"size": "stop_count"})
    )

    if "distance_km" in working.columns:
        avg_distance = (
            working.groupby(["end_location", "lat_round", "lon_round"], as_index=False)["distance_km"]
            .mean()
            .rename(columns={"distance_km": "avg_distance_km"})
        )
        grouped = grouped.merge(
            avg_distance,
            on=["end_location", "lat_round", "lon_round"],
            how="left"
        )

    if "speed_avg" in working.columns:
        avg_speed = (
            working.groupby(["end_location", "lat_round", "lon_round"], as_index=False)["speed_avg"]
            .mean()
            .rename(columns={"speed_avg": "avg_speed"})
        )
        grouped = grouped.merge(
            avg_speed,
            on=["end_location", "lat_round", "lon_round"],
            how="left"
        )

    grouped = grouped.rename(columns={
        "end_location": "location_name",
        "lat_round": "latitude",
        "lon_round": "longitude",
    })

    grouped = grouped.sort_values("stop_count", ascending=False).reset_index(drop=True)

    return grouped