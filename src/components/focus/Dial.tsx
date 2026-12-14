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
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const color =
    state === "completed" || state === "paused" ? "#f2eee6" : kind === "break" ? "#a1d7c4" : "#e3a33c";
  const value = Math.round(clamped * 100);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[16rem] sm:max-w-[21rem]">
      <svg
        viewBox="0 0 256 256"
        className="h-full w-full"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={state === "completed" ? label : `${time} · ${label}`}
      >
        <circle cx="128" cy="128" r="122" fill="none" stroke={color} strokeOpacity=".25" strokeWidth="3"
          pathLength="240" strokeDasharray="1 3" transform="rotate(-90 128 128)" />
        <circle cx="128" cy="128" r={radius} fill="none" stroke="#394047" strokeWidth="3" />
        <circle
          cx="128"
          cy="128"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="transition-[stroke-dashoffset,stroke,opacity] duration-500 ease-out"
          transform="rotate(-90 128 128)"
          opacity={state === "idle" ? 0.35 : clamped > 0 ? 1 : 0}
        />
        <circle cx="128" cy="128" r="94" fill={state === "completed" ? "#302820" : "#181b1f"} stroke="#282e33" />
        {state === "completed" && (
          <circle cx="128" cy="128" r="102" fill="none" stroke="#E3A33C" strokeWidth="2" opacity="0.35" />
        )}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <span className="text-xs font-medium text-muted sm:text-sm">{label}</span>
        <span className="font-mono text-[clamp(2.6rem,9.5vw,4.5rem)] leading-none tracking-[-0.09em] tabular-nums text-ink">{time}</span>
      </div>
    </div>
  );
}
