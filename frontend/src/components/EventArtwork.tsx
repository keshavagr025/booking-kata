import { Mic2, Presentation, Trophy, Drama, Wrench, Sparkles } from 'lucide-react';
import { getCategoryCover } from '../utils/eventStatus';

/** Renders a stylized atmospheric cover banner tailored to each event category. */
export function EventArtwork({ category }: { category: string }) {
  const key = category.toLowerCase();
  const gradient = getCategoryCover(category);

  let Icon = Sparkles;
  if (key === 'concert') Icon = Mic2;
  else if (key === 'conference') Icon = Presentation;
  else if (key === 'sports') Icon = Trophy;
  else if (key === 'theatre') Icon = Drama;
  else if (key === 'workshop') Icon = Wrench;

  return (
    <div className={`relative h-36 w-full overflow-hidden bg-gradient-to-br ${gradient}`}>
      {/* Subtle geometric lighting pattern */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 160"
        className="absolute inset-0 h-full w-full opacity-25 mix-blend-overlay"
        preserveAspectRatio="none"
      >
        <circle cx="340" cy="24" r="78" fill="white" fillOpacity="0.45" />
        <circle cx="70" cy="145" r="64" fill="white" fillOpacity="0.25" />
        <path
          d="M0 118 Q 110 70 215 112 T 400 88 L 400 160 L 0 160 Z"
          fill="white"
          fillOpacity="0.25"
        />
      </svg>

      {/* Watermark category icon */}
      <div className="absolute -bottom-3 right-4 text-white/20 transition-transform duration-500 group-hover:scale-110">
        <Icon size={88} strokeWidth={1.5} />
      </div>
    </div>
  );
}
