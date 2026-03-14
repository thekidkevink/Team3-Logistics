export default function DashboardShell({ children }) {
  return (
    <div className="min-h-screen px-4 py-6 md:px-6 xl:px-8">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-6 rounded-[28px] border border-white/10 bg-white/6 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.32)] backdrop-blur-2xl">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.22em] text-cyan-300">
                AI Logistics Command Center
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">
                Real-Time Dispatch + Driver Guidance
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
                Assign the right truck to the right route, then guide the driver
                live from their current GPS position to the next stop using
                traffic-aware routing.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  Mode
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  Live Tracking
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  Routing
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  Driving Traffic
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  Vision
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  Fleet Intelligence
                </div>
              </div>
            </div>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
