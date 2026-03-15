import pandas as pd
import re
from pathlib import Path


DELIVERY_WINDOW_START_HOUR = 23  # 11 PM
DELIVERY_WINDOW_END_HOUR = 11    # 11 AM (exclusive)


def flatten_column_name(col) -> str:
    if isinstance(col, tuple):
        parts = [str(part).strip() for part in col if pd.notna(part)]
        parts = [part for part in parts if part and not part.startswith("Unnamed")]
        return "_".join(parts).lower().replace(" ", "_")
    return str(col).strip().lower().replace(" ", "_")


def parse_coordinate(coord_text):
    if pd.isna(coord_text):
        return None, None

    text = str(coord_text).strip()
    match = re.search(r"\(?\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\)?", text)
    if not match:
        return None, None

    first = float(match.group(1))
    second = float(match.group(2))

    # Expected in your sheets: latitude, longitude
    return first, second


def is_in_delivery_window(ts: pd.Timestamp) -> bool:
    if pd.isna(ts):
        return False
    hour = ts.hour
    return hour >= DELIVERY_WINDOW_START_HOUR or hour < DELIVERY_WINDOW_END_HOUR


def get_operational_day(ts: pd.Timestamp):
    """
    Newspaper delivery day logic:
    - 23:00 to 23:59 belongs to that calendar day
    - 00:00 to 10:59 belongs to the previous calendar day
    - everything else is not part of the delivery window
    """
    if pd.isna(ts):
        return None

    hour = ts.hour

    if hour >= DELIVERY_WINDOW_START_HOUR:
        return ts.date().isoformat()

    if hour < DELIVERY_WINDOW_END_HOUR:
        return (ts - pd.Timedelta(days=1)).date().isoformat()

    return None


def load_and_clean_file(file_path: str) -> pd.DataFrame:
    df = pd.read_excel(file_path, header=[0, 1])

    df.columns = [flatten_column_name(col) for col in df.columns]
    df["vehicle_name"] = Path(file_path).stem

    rename_map = {
        "end_end_time": "end_time",
        "end_end_location": "end_location",
        "end_end_coordinate": "end_coordinate",
        "start_start_time": "start_time",
        "start_start_location": "start_location",
        "start_start_coordinate": "start_coordinate",
        "distance": "distance_km",
        "distance_distance": "distance_km",
        "total_distance": "total_distance_km",
        "total_distance_total_distance": "total_distance_km",
        "running_running": "running_time",
        "idle_idle": "idle_time",
        "work_work": "work_time",
        "inactive_inactive": "inactive_time",
        "stop_stop": "stop_time",
        "speed_avg": "speed_avg",
        "speed_max": "speed_max",
        "driver_driver": "driver_name",
        "object_object": "vehicle_object",
        "imei_no_imei_no": "imei_no",
    }

    df = df.rename(columns=rename_map)

    wanted_columns = [
        "vehicle_name",
        "driver_name",
        "imei_no",
        "start_time",
        "start_location",
        "start_coordinate",
        "end_time",
        "end_location",
        "end_coordinate",
        "distance_km",
        "total_distance_km",
        "running_time",
        "idle_time",
        "work_time",
        "inactive_time",
        "stop_time",
        "speed_avg",
        "speed_max",
    ]

    existing_columns = [col for col in wanted_columns if col in df.columns]
    df = df[existing_columns].copy()

    for col in ["start_time", "end_time"]:
        if col in df.columns:
            df[col] = pd.to_datetime(df[col], dayfirst=True, errors="coerce")

    if "end_coordinate" in df.columns:
        end_coords = df["end_coordinate"].apply(parse_coordinate)
        df["end_latitude"] = end_coords.apply(lambda x: x[0])
        df["end_longitude"] = end_coords.apply(lambda x: x[1])

    if "start_coordinate" in df.columns:
        start_coords = df["start_coordinate"].apply(parse_coordinate)
        df["start_latitude"] = start_coords.apply(lambda x: x[0])
        df["start_longitude"] = start_coords.apply(lambda x: x[1])

    numeric_columns = ["distance_km", "total_distance_km", "speed_avg", "speed_max"]
    for col in numeric_columns:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")

    # Optional duration parsing for reporting only
    for col in ["running_time", "idle_time", "work_time", "inactive_time", "stop_time"]:
        if col in df.columns:
            df[col] = pd.to_timedelta(df[col], errors="coerce")

    if "end_latitude" in df.columns and "end_longitude" in df.columns:
        df = df.dropna(subset=["end_latitude", "end_longitude"]).copy()

    # Choose the most reliable timestamp for delivery-window filtering
    if "end_time" in df.columns and df["end_time"].notna().any():
        primary_time_col = "end_time"
    elif "start_time" in df.columns and df["start_time"].notna().any():
        primary_time_col = "start_time"
    else:
        df["route_day"] = None
        df["is_delivery_window"] = False
        return df.reset_index(drop=True)

    df["is_delivery_window"] = df[primary_time_col].apply(is_in_delivery_window)
    df = df[df["is_delivery_window"]].copy()

    df["route_day"] = df[primary_time_col].apply(get_operational_day)
    df = df[df["route_day"].notna()].copy()

    return df.reset_index(drop=True)


def load_all_logs(file_paths: list[str]) -> pd.DataFrame:
    frames = [load_and_clean_file(file_path) for file_path in file_paths]
    return pd.concat(frames, ignore_index=True)


if __name__ == "__main__":
    test_file = "routing-engine/data/N164-523W(edited).xlsx"
    df = load_and_clean_file(test_file)
    print(df.columns.tolist())
    print(df[["start_time", "end_time", "route_day"]].head())