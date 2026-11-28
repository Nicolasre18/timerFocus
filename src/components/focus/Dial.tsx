export function Dial({
  progress,
  time,
  label,
  kind,
}: {
  progress: number;
  time: string;
  label: string;
  kind: "focus" | "break" | "idle";
}) {
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const color = kind === "focus" ? "#E3A33C" : kind === "break" ? "#4F7F78" : "#9BA3A8";

  return (
    <div className="relative mx-auto aspect-square w-full max-w-72">
      <svg viewBox="0 0 256 256" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="128" cy="128" r={radius} fill="none" stroke="#24282D" strokeWidth="10" />
        <circle
          cx="128"
          cy="128"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(1, Math.max(0, progress)))}
          className="transition-[stroke-dashoffset] duration-300"
        />
        <circle cx="128" cy="128" r="94" fill="#1C1F23" stroke="#24282D" strokeWidth="1" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="text-xs uppercase tracking-[0.35em] text-muted">{label}</span>
        <span className="display text-6xl tabular-nums text-ink sm:text-7xl">{time}</span>
      </div>
    </div>
  );
}
