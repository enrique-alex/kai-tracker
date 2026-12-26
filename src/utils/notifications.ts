export type NotificationSupportStatus =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported'
  | 'ios-needs-pwa';

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPad|iPhone|iPod/i.test(ua);
  const isIPadOS =
    typeof navigator.platform === 'string' &&
    navigator.platform === 'MacIntel' &&
    navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const matchStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(nav.standalone || matchStandalone);
}

export function getNotificationStatus(): NotificationSupportStatus {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIOSDevice() && !isStandalonePWA()) {
    return 'ios-needs-pwa';
  }
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationSupportStatus> {
  const current = getNotificationStatus();
  if (current === 'ios-needs-pwa' || current === 'unsupported') {
    return current;
  }
  if (current === 'granted' || current === 'denied') {
    return current;
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return 'denied';
  }
}

export async function sendTimerFinishedNotification(
  label: string,
  enabled: boolean
): Promise<boolean> {
  if (!enabled || typeof window === 'undefined') return false;
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  const iconUrl = new URL('./icon-192.png', window.location.href).href;
  const title = 'Repos terminé — Winter Arc';
  const options: NotificationOptions = {
    body: label || 'Prêt pour la série suivante.',
    icon: iconUrl,
    badge: iconUrl,
    tag: 'winter-arc-rest-timer',
  };

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1000)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification constructor below
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
