type DialState = "idle" | "active" | "paused" | "completed";

export function Dial({
  progress,
  time,
  label,
  kind,
  state = "idle",
}: {
  progress: number;
  time: string;
  label: string;
  kind: "focus" | "break" | "idle";
  state?: DialState;
}) {
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const color =
    state === "completed" ? "#F2EEE6" : kind === "focus" ? "#E3A33C" : kind === "break" ? "#4F7F78" : "#9BA3A8";
  const track = state === "paused" ? "#2A2F35" : "#24282D";
  const center = state === "completed" ? "#2A241C" : "#1C1F23";
  const value = Math.round(clamped * 100);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-72">
      <svg
        viewBox="0 0 256 256"
        className={`h-full w-full -rotate-90 ${state === "paused" ? "opacity-70" : ""}`}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${time} restantes`}
      >
        <circle cx="128" cy="128" r={radius} fill="none" stroke={track} strokeWidth="10" />
        <circle
          cx="128"
          cy="128"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="transition-[stroke-dashoffset,stroke,opacity] duration-500 ease-out"
          opacity={state === "paused" ? 0.55 : 1}
        />
        <circle cx="128" cy="128" r="94" fill={center} stroke="#24282D" strokeWidth="1" />
        {state === "completed" && (
          <circle cx="128" cy="128" r="102" fill="none" stroke="#E3A33C" strokeWidth="2" opacity="0.35" />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="text-xs uppercase tracking-[0.35em] text-muted">{label}</span>
        <span className={`display text-6xl tabular-nums text-ink sm:text-7xl ${state === "completed" ? "animate-pulse" : ""}`}>{time}</span>
        {state === "completed" && <span className="text-xs uppercase tracking-[0.25em] text-amber">Completado</span>}
      </div>
    </div>
  );
}
