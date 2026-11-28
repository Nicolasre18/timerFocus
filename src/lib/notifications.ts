export function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "default") void Notification.requestPermission();
}

export function announce(title: string, body: string, soundEnabled: boolean) {
  if (typeof window === "undefined") return;

  if (soundEnabled) {
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 660;
      gain.gain.value = 0.08;
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.35);
      oscillator.onended = () => void context.close();
    } catch {
      // El sonido es un complemento; el aviso visual sigue funcionando.
    }
  }

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
      // En móvil puede requerir service worker; el banner y el sonido ya se emitieron.
    }
  }
}
