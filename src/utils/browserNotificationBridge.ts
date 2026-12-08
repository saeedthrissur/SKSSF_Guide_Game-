/**
 * browserNotificationBridge.ts
 * Standard Browser Web Notifications API helper for desktop & mobile browsers.
 * Enables real browser notifications while the app/tab is active or open in background.
 * Note: True offline/closed-browser push delivery (like native apps) requires a
 * dedicated Web Push backend (VAPID keys + Push Service Worker subscription).
 */

const STORAGE_KEY_BROWSER_NOTIF_ENABLED = 'skssf_browser_notifications_enabled_v1';

export type BrowserNotifPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): BrowserNotifPermissionState {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission as BrowserNotifPermissionState;
}

export function isBrowserNotifPreferenceEnabled(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BROWSER_NOTIF_ENABLED);
    if (raw === null) return getBrowserNotificationPermission() === 'granted';
    return raw === '1';
  } catch {
    return false;
  }
}

export function setBrowserNotifPreferenceEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY_BROWSER_NOTIF_ENABLED, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotifPermissionState> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  try {
    const result = await window.Notification.requestPermission();
    if (result === 'granted') {
      setBrowserNotifPreferenceEnabled(true);
    } else {
      setBrowserNotifPreferenceEnabled(false);
    }
    return result as BrowserNotifPermissionState;
  } catch {
    return getBrowserNotificationPermission();
  }
}

export function dispatchBrowserNotification(
  title: string,
  body: string,
  tag?: string
): boolean {
  if (!isBrowserNotificationSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;
  if (!isBrowserNotifPreferenceEnabled()) return false;

  try {
    const notif = new window.Notification(title, {
      body,
      tag: tag || 'skssf-ilm-notify',
      icon: '/assets/illustrations/image_26225796.png',
      badge: '/assets/illustrations/image_26225796.png',
      silent: false,
    });
    notif.onclick = () => {
      try {
        window.focus();
        notif.close();
      } catch {
        // ignore focus errors inside sandboxed iframes
      }
    };
    return true;
  } catch {
    return false;
  }
}
