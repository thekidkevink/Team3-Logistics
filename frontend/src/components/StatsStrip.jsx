import { metersToKm } from "../utils/formatters";

export default function StatsStrip({ summary }) {
  const cards = [
    {
      title: "Optimized Distance",
      value: `${metersToKm(summary?.optimized_distance_m ?? summary?.total_distance_m)} km`,
    },
    {
      title: "Baseline Distance",
      value: `${metersToKm(summary?.baseline_distance_m)} km`,
    },
    {
      title: "Distance Saved",
      value: `${metersToKm(summary?.distance_saved_m)} km`,
    },
    {
      title: "Improvement",
      value: `${summary?.percent_improvement ?? 0}%`,
    },
    {
      title: "Active Trucks",
      value: `${summary?.active_trucks ?? 0}`,
    },
    {
      title: "Assigned Stops",
      value: `${summary?.total_assigned_stops ?? 0}`,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <div
          key={card.title}
          className="rounded-2xl border border-white/10 bg-white/6 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl"
        >
          <div className="text-sm text-slate-400">{card.title}</div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}
