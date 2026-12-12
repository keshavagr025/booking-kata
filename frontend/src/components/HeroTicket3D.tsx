import { useState, type MouseEvent } from 'react';
import { Radio, Sparkles, Ticket } from 'lucide-react';

interface HeroTicket3DProps {
  title?: string;
  subtitle?: string;
  seatsCount?: number;
  live?: boolean;
}

/** Interactive 3D floating VIP ticket pass centerpiece with layered Z-depth and metallic shimmer. */
export function HeroTicket3D({
  title = 'VIP LIVE PASS',
  subtitle = 'Front-Row Access',
  seatsCount,
  live = true
}: HeroTicket3DProps) {
  const [rotation, setRotation] = useState<{ rx: number; ry: number; hovering: boolean }>({
    rx: 8,
    ry: -10,
    hovering: false
  });

  function onMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setRotation({ rx: -py * 22, ry: px * 26, hovering: true });
  }

  function onLeave() {
    setRotation({ rx: 8, ry: -10, hovering: false });
  }

  return (
    <div
      className="perspective-1000 relative mx-auto w-full max-w-[300px] select-none py-2"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      data-testid="hero-ticket-3d"
    >
      {/* 3D soft shadow beneath floating pass */}
      <div
        aria-hidden="true"
        className="mx-auto h-5 w-4/5 translate-y-44 rounded-full bg-indigo-950/20 blur-xl transition-transform duration-300"
      />

      <div
        className={`preserve-3d relative -mt-5 rounded-3xl border border-white/40 bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-500 p-5 text-white shadow-2xl shadow-indigo-600/30 transition-transform duration-200 ease-out ${
          rotation.hovering ? '' : 'animate-float-3d'
        }`}
        style={
          rotation.hovering
            ? { transform: `rotateX(${rotation.rx.toFixed(1)}deg) rotateY(${rotation.ry.toFixed(1)}deg) scale3d(1.03,1.03,1.03)` }
            : undefined
        }
      >
        {/* Holographic specular sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-tr from-white/5 via-white/25 to-transparent opacity-70"
        />

        {/* Floating top badge in Z-space */}
        <div className="translate-z-20 relative flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
            <Radio size={10} className={live ? 'animate-pulse text-emerald-300' : ''} />
            {live ? 'Live Sync' : 'Instant Pass'}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
            <Ticket size={15} />
          </span>
        </div>

        {/* Center 3D popped title */}
        <div className="translate-z-30 relative mt-5">
          <p className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.22em] text-amber-200">
            <Sparkles size={10} /> EVENTHUB 3D PASS
          </p>
          <p className="font-display mt-1 text-xl font-extrabold tracking-tight">{title}</p>
          <p className="text-xs text-white/80">{subtitle}</p>
        </div>

        {/* Bottom ticket stub strip */}
        <div className="translate-z-10 relative mt-5 flex items-center justify-between border-t border-dashed border-white/30 pt-3 text-[11px]">
          <span className="font-mono font-semibold text-white/90">ADMIT · ALL ACCESS</span>
          {typeof seatsCount === 'number' && (
            <span className="rounded-lg bg-emerald-400/25 px-2 py-0.5 font-bold text-emerald-100">
              {seatsCount} live
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
