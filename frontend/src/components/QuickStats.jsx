import {
  TruckIcon,
  MapPinIcon,
  ClockIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";

export default function QuickStats({ summary }) {
  const stats = [
    {
      name: "Active Trucks",
      value: summary?.active_trucks || 0,
      icon: TruckIcon,
      change: "+2",
      changeType: "increase",
      bgColor: "bg-blue-50",
      iconColor: "text-blue-600",
      borderColor: "border-blue-200",
    },
    {
      name: "Total Delivery Points",
      value: summary?.total_assigned_stops || 0,
      icon: MapPinIcon,
      change: "+12",
      changeType: "increase",
      bgColor: "bg-purple-50",
      iconColor: "text-purple-600",
      borderColor: "border-purple-200",
    },
    {
      name: "On-Time Rate",
      value: "97%",
      icon: ClockIcon,
      change: "+5%",
      changeType: "increase",
      bgColor: "bg-green-50",
      iconColor: "text-green-600",
      borderColor: "border-green-200",
    },
    {
      name: "Efficiency",
      value: `${summary?.percent_improvement || 0}%`,
      icon: ChartBarIcon,
      change: "+12%",
      changeType: "increase",
      bgColor: "bg-amber-50",
      iconColor: "text-amber-600",
      borderColor: "border-amber-200",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                {stat.name}
              </p>
              <p className="text-lg sm:text-2xl font-semibold text-slate-900 mt-1">
                {stat.value}
              </p>
            </div>
            <div
              className={`p-2 sm:p-3 rounded-lg ${stat.bgColor} ${stat.iconColor}`}
            >
              <stat.icon className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
          {/* <div className="mt-2 sm:mt-4 flex items-center gap-1 sm:gap-2">
            <span
              className={`text-xs font-medium ${
                stat.changeType === "increase"
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {stat.change}
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              vs last week
            </span>
          </div> */}
        </div>
      ))}
    </div>
  );
}
