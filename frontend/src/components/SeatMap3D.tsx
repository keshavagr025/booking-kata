interface SeatMap3DProps {
  seatsAvailable: number;
  selectedTickets: number;
  onSelectCount: (count: number) => void;
}

const TOTAL_DISPLAY_SEATS = 24;

/** Interactive 3D perspective venue mini seat-map inside BookModal. */
export function SeatMap3D({ seatsAvailable, selectedTickets, onSelectCount }: SeatMap3DProps) {
  const openSlots = Math.min(TOTAL_DISPLAY_SEATS, Math.max(0, seatsAvailable));
  const takenSlots = TOTAL_DISPLAY_SEATS - openSlots;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-950 p-3.5 text-white shadow-inner">
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
        <span className="font-semibold uppercase tracking-wider text-indigo-300">3D Venue Preview</span>
        <div className="flex items-center gap-2.5 text-[10px]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-indigo-500" /> Selected
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-emerald-400/80" /> Open
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-slate-700" /> Taken
          </span>
        </div>
      </div>

      {/* Tilted 3D Stage & Seat Grid */}
      <div style={{ perspective: '700px' }} className="py-1">
        <div
          style={{ transform: 'rotateX(22deg)' }}
          className="mx-auto max-w-[260px] space-y-2.5 transition-transform duration-300"
        >
          {/* Stage Curve */}
          <div className="mx-auto h-4 w-4/5 rounded-t-full border-t-2 border-indigo-400 bg-gradient-to-b from-indigo-500/40 to-transparent text-center text-[9px] font-bold tracking-[0.25em] text-indigo-200">
            STAGE
          </div>

          {/* 3 Rows × 8 Seats */}
          <div className="grid grid-cols-8 gap-1.5" role="group" aria-label="Interactive seat map preview">
            {Array.from({ length: TOTAL_DISPLAY_SEATS }).map((_, index) => {
              const isTaken = index < takenSlots;
              const openIndex = index - takenSlots; // 0 .. openSlots-1
              const isSelected = !isTaken && openIndex < selectedTickets;

              return (
                <button
                  key={index}
                  type="button"
                  disabled={isTaken}
                  onClick={() => {
                    if (!isTaken) {
                      const nextCount = Math.min(seatsAvailable, openIndex + 1);
                      onSelectCount(Math.max(1, nextCount));
                    }
                  }}
                  aria-label={isTaken ? `Seat ${index + 1} unavailable` : `Select ${openIndex + 1} ticket(s)`}
                  className={`h-4 rounded-md border transition-all ${
                    isTaken
                      ? 'cursor-not-allowed border-slate-800 bg-slate-800/80'
                      : isSelected
                        ? 'scale-105 border-indigo-300 bg-indigo-500 shadow-sm shadow-indigo-500/50'
                        : 'border-emerald-400/50 bg-emerald-400/20 hover:bg-emerald-400/40'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
