export function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "default") void Notification.requestPermission();
}

const SOUND_PRESETS: Record<string, { type: OscillatorType; freq: number; duration: number; gain: number }> = {
  bell: { type: "sine", freq: 660, duration: 0.35, gain: 0.08 },
  chime: { type: "triangle", freq: 880, duration: 0.45, gain: 0.07 },
  pulse: { type: "square", freq: 520, duration: 0.22, gain: 0.04 },
};

export function playSound(soundName = "bell") {
  if (typeof window === "undefined") return;
  const preset = SOUND_PRESETS[soundName] ?? SOUND_PRESETS.bell;
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = preset.type;
    oscillator.frequency.value = preset.freq;
    gain.gain.value = preset.gain;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + preset.duration);
    oscillator.onended = () => void context.close();
  } catch {
    // El sonido es un complemento; el aviso visual sigue funcionando.
  }
}

export function announce(title: string, body: string, soundEnabled: boolean, soundName = "bell") {
  if (typeof window === "undefined") return;

  if (soundEnabled) playSound(soundName);

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
      // En móvil puede requerir service worker; el banner y el sonido ya se emitieron.
    }
  }
}
