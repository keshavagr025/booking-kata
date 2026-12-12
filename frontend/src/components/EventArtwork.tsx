/** Renders rich, multi-layered atmospheric SVG stage artwork per event category. */
export function EventArtwork({ category }: { category: string }) {
  const key = category.toLowerCase();

  if (key === 'concert') {
    return (
      <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#1A0B3B] via-[#4C1D95] to-[#BE185D]">
        <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="beam1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="beam2" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Spotlight beams */}
          <polygon points="80,0 120,0 260,180 140,180" fill="url(#beam1)" />
          <polygon points="290,0 330,0 240,180 130,180" fill="url(#beam2)" />
          {/* Bokeh lights */}
          <circle cx="320" cy="45" r="28" fill="#F472B6" fillOpacity="0.22" />
          <circle cx="95" cy="52" r="22" fill="#A78BFA" fillOpacity="0.25" />
          <circle cx="235" cy="36" r="14" fill="#FDE047" fillOpacity="0.3" />
          {/* Equalizer soundbars */}
          <g fill="#FFFFFF" fillOpacity="0.24">
            <rect x="130" y="96" width="6" height="44" rx="3" />
            <rect x="142" y="78" width="6" height="62" rx="3" />
            <rect x="154" y="64" width="6" height="76" rx="3" />
            <rect x="166" y="88" width="6" height="52" rx="3" />
            <rect x="178" y="54" width="6" height="86" rx="3" />
            <rect x="190" y="72" width="6" height="68" rx="3" />
            <rect x="202" y="48" width="6" height="92" rx="3" />
            <rect x="214" y="66" width="6" height="74" rx="3" />
            <rect x="226" y="84" width="6" height="56" rx="3" />
            <rect x="238" y="58" width="6" height="82" rx="3" />
            <rect x="250" y="92" width="6" height="48" rx="3" />
          </g>
          {/* Crowd silhouette wave */}
          <path
            d="M0 165 Q 35 142 65 162 Q 100 138 135 160 Q 170 136 210 158 Q 250 134 290 160 Q 340 138 400 158 L 400 180 L 0 180 Z"
            fill="#090418"
            fillOpacity="0.55"
          />
        </svg>
      </div>
    );
  }

  if (key === 'conference') {
    return (
      <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#08203E] via-[#0F4C81] to-[#0284C7]">
        <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* Perspective architectural grid */}
          <g stroke="#7DD3FC" strokeOpacity="0.22" strokeWidth="1">
            <line x1="0" y1="130" x2="400" y2="130" />
            <line x1="0" y1="150" x2="400" y2="150" />
            <line x1="0" y1="170" x2="400" y2="170" />
            <line x1="200" y1="70" x2="0" y2="180" />
            <line x1="200" y1="70" x2="100" y2="180" />
            <line x1="200" y1="70" x2="200" y2="180" />
            <line x1="200" y1="70" x2="300" y2="180" />
            <line x1="200" y1="70" x2="400" y2="180" />
          </g>
          {/* Keynote screen & glowing rings */}
          <circle cx="275" cy="70" r="65" fill="#38BDF8" fillOpacity="0.16" />
          <circle cx="275" cy="70" r="42" stroke="#BAE6FD" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
          <rect x="195" y="42" width="145" height="72" rx="10" fill="#0F172A" fillOpacity="0.45" stroke="#7DD3FC" strokeOpacity="0.4" />
          <rect x="212" y="58" width="68" height="7" rx="3.5" fill="#38BDF8" fillOpacity="0.7" />
          <rect x="212" y="72" width="104" height="5" rx="2.5" fill="#E0F2FE" fillOpacity="0.45" />
          <rect x="212" y="84" width="84" height="5" rx="2.5" fill="#E0F2FE" fillOpacity="0.35" />
          {/* Stage glow */}
          <ellipse cx="200" cy="148" rx="140" ry="18" fill="#38BDF8" fillOpacity="0.18" />
        </svg>
      </div>
    );
  }

  if (key === 'sports') {
    return (
      <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0D9488]">
        <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* Floodlights */}
          <polygon points="50,0 90,0 210,180 90,180" fill="#A7F3D0" fillOpacity="0.18" />
          <polygon points="350,0 310,0 190,180 310,180" fill="#6EE7B7" fillOpacity="0.18" />
          {/* Stadium pitch arcs */}
          <ellipse cx="240" cy="145" rx="150" ry="48" fill="#022C22" fillOpacity="0.35" stroke="#6EE7B7" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="240" cy="145" r="26" stroke="#A7F3D0" strokeOpacity="0.5" strokeWidth="2" fill="none" />
          <line x1="240" y1="97" x2="240" y2="180" stroke="#A7F3D0" strokeOpacity="0.45" strokeWidth="2" />
          {/* Stadium floodlight towers */}
          <circle cx="68" cy="24" r="14" fill="#ECFDF5" fillOpacity="0.3" />
          <circle cx="332" cy="24" r="14" fill="#ECFDF5" fillOpacity="0.3" />
        </svg>
      </div>
    );
  }

  if (key === 'theatre') {
    return (
      <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#450A0A] via-[#9F1239] to-[#D97706]">
        <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* Warm stage spotlight */}
          <polygon points="200,0 105,180 295,180" fill="#FDE68A" fillOpacity="0.25" />
          {/* Stage floor */}
          <ellipse cx="200" cy="164" rx="135" ry="22" fill="#FEF3C7" fillOpacity="0.22" />
          {/* Draped velvet curtains */}
          <path d="M0 0 L95 0 Q 70 85 95 180 L0 180 Z" fill="#2A040A" fillOpacity="0.65" />
          <path d="M400 0 L305 0 Q 330 85 305 180 L400 180 Z" fill="#2A040A" fillOpacity="0.65" />
          <path d="M0 0 Q 200 45 400 0 L400 22 Q 200 62 0 22 Z" fill="#450A0A" fillOpacity="0.7" />
          {/* Subtle dramatic arch */}
          <circle cx="200" cy="78" r="26" fill="#FBBF24" fillOpacity="0.2" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#4338CA] to-[#E11D48]">
      <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g stroke="#E0E7FF" strokeOpacity="0.2" strokeWidth="1">
          <path d="M0 40 H400 M0 80 H400 M0 120 H400 M0 160 H400" />
          <path d="M60 0 V180 M140 0 V180 M220 0 V180 M300 0 V180 M380 0 V180" />
        </g>
        <polygon points="260,36 310,64 310,120 260,148 210,120 210,64" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeOpacity="0.3" />
        <circle cx="260" cy="92" r="24" fill="#FB7185" fillOpacity="0.3" />
      </svg>
    </div>
  );
}
