import os
import shutil
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from processing.day_route_analysis import analyze_uploaded_route_sheet

app = FastAPI(title="Route Sheet Optimizer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("routing-engine/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/route-sheet/upload")
async def upload_route_sheet(file: UploadFile = File(...)):
    if not file.filename.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Please upload an Excel file.")

    file_id = str(uuid.uuid4())
    suffix = Path(file.filename).suffix
    saved_path = UPLOAD_DIR / f"{file_id}{suffix}"

    with saved_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = analyze_uploaded_route_sheet(str(saved_path))
    except Exception as exc:
        if saved_path.exists():
            os.remove(saved_path)
        raise HTTPException(status_code=400, detail=str(exc))

    return {
        "fileId": file_id,
        "fileName": file.filename,
        "availableDays": result["available_days"],
        "selectedDay": result["selected_day"],
        "preview": result,
    }


@app.post("/api/route-sheet/analyze")
async def analyze_route_sheet(file_id: str = Form(...), day: str = Form(...)):
    matches = list(UPLOAD_DIR.glob(f"{file_id}.*"))
    if not matches:
        raise HTTPException(status_code=404, detail="Uploaded file not found.")

    file_path = matches[0]

    try:
        result = analyze_uploaded_route_sheet(str(file_path), day=day)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    return result