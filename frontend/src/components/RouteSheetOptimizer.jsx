import { useState } from "react";
import {
  ArrowUpTrayIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  MapIcon,
} from "@heroicons/react/24/outline";
import MapPanel from "./MapPanel";

function SummaryCard({ label, value, accent = "text-slate-900" }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${accent}`}>{value}</p>
    </div>
  );
}

function RouteList({ title, stops, color = "blue" }) {
  const activeColor =
    color === "green"
      ? "bg-green-100 text-green-700 border-green-200"
      : "bg-blue-100 text-blue-700 border-blue-200";

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">{title}</h3>

      <div className="space-y-3 max-h-[480px] overflow-y-auto">
        {stops?.map((stop, idx) => (
          <div
            key={`${stop.location_name}-${idx}`}
            className="flex items-start gap-3"
          >
            <div
              className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-semibold ${activeColor}`}
            >
              {idx + 1}
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">
                {stop.location_name}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stop.latitude}, {stop.longitude}
              </p>
              {stop.visit_time && (
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(stop.visit_time).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RouteSheetOptimizer() {
  const [file, setFile] = useState(null);
  const [fileId, setFileId] = useState("");
  const [availableDays, setAvailableDays] = useState([]);
  const [selectedDay, setSelectedDay] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  const uploadFile = async () => {
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://localhost:8000/api/route-sheet/upload",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Upload failed");
      }

      setFileId(data.fileId);
      setAvailableDays(data.availableDays || []);
      setSelectedDay(data.selectedDay || "");
      setAnalysis(data.preview || null);
    } catch (err) {
      setError(err.message || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const analyzeSelectedDay = async () => {
    if (!fileId || !selectedDay) return;

    setAnalyzing(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file_id", fileId);
      formData.append("day", selectedDay);

      const response = await fetch(
        "http://localhost:8000/api/route-sheet/analyze",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed");
      }

      setAnalysis(data);
    } catch (err) {
      setError(err.message || "Failed to analyze selected day");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Route Sheet Analysis
        </h2>
        <p className="text-slate-500 mt-1">
          Upload a daily route log, reconstruct the actual trip, and compare it
          with an optimized stop order for future deliveries.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Upload Route Sheet
            </label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
            {file && (
              <p className="text-sm text-slate-500 mt-2">
                Selected file: {file.name}
              </p>
            )}
          </div>

          <div className="flex items-end">
            <button
              onClick={uploadFile}
              disabled={!file || uploading}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <ArrowUpTrayIcon className="w-5 h-5" />
                  Upload & Scan
                </>
              )}
            </button>
          </div>
        </div>

        {availableDays.length > 0 && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Select Day
              </label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              >
                {availableDays.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={analyzeSelectedDay}
                disabled={!selectedDay || analyzing}
                className="w-full px-4 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <ArrowPathIcon className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <MapIcon className="w-5 h-5" />
                    Analyze Selected Day
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
      </div>

      {analysis && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <SummaryCard
              label="Actual Distance"
              value={`${analysis.comparison.actual_distance_km} km`}
            />
            <SummaryCard
              label="Optimized Distance"
              value={`${analysis.comparison.optimized_distance_km} km`}
            />
            <SummaryCard
              label="Distance Saved"
              value={`${analysis.comparison.distance_saved_km} km`}
              accent="text-green-600"
            />
            <SummaryCard
              label="Improvement"
              value={`${analysis.comparison.percent_improvement}%`}
              accent="text-green-600"
            />
            <SummaryCard
              label="Coverage Check"
              value={
                analysis.coverage?.all_required_stops_preserved
                  ? "All stops kept"
                  : "Check stops"
              }
              accent={
                analysis.coverage?.all_required_stops_preserved
                  ? "text-green-600"
                  : "text-amber-600"
              }
            />
          </div>

          <MapPanel
            actualRouteStops={analysis.actual_route?.stops}
            actualRouteGeometry={analysis.actual_route_mapbox?.geometry}
            optimizedRouteStops={analysis.optimized_route?.stops}
            optimizedRouteGeometry={analysis.optimized_route_mapbox?.geometry}
          />

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Day Summary
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Selected Day</p>
                <p className="font-medium text-slate-900 mt-1">
                  {analysis.selected_day}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Vehicle</p>
                <p className="font-medium text-slate-900 mt-1">
                  {analysis.actual_route.vehicle_name || "Unknown"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Driver</p>
                <p className="font-medium text-slate-900 mt-1">
                  {analysis.actual_route.driver_name || "Unknown"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Delivery Stops</p>
                <p className="font-medium text-slate-900 mt-1">
                  {analysis.actual_route.delivery_stop_count}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Total Idle Time</p>
                <p className="font-medium text-slate-900 mt-1">
                  {analysis.actual_route.total_idle_time || "N/A"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <RouteList
              title="Actual Route Taken"
              stops={analysis.actual_route.stops}
              color="blue"
            />
            <RouteList
              title="Optimized Route Suggestion"
              stops={analysis.optimized_route.stops}
              color="green"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircleIcon className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-semibold text-slate-900">
                Optimization Insights
              </h3>
            </div>

            <div className="space-y-3">
              {analysis.insights?.map((insight, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700"
                >
                  {insight}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
