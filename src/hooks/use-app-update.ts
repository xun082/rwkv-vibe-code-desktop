import { useCallback, useEffect, useRef, useState } from 'react';
import { appUpdateStatus, checkAppUpdate, desktop, installAppUpdate, type AppUpdateProgress } from '../bridge';

const MIN_CHECK_INTERVAL = 5 * 60_000;
const PERIODIC_CHECK_INTERVAL = 30 * 60_000;

function errorMessage(error: unknown, fallback: string) {
  if (typeof error === 'string' && error) return error;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function useAppUpdate(busy: boolean) {
  const [status, setStatus] = useState<Awaited<ReturnType<typeof appUpdateStatus>> | null>(null);
  const [available, setAvailable] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [progress, setProgress] = useState<AppUpdateProgress | { phase: 'restarting' } | null>(null);
  const [failure, setFailure] = useState<{ version: string; message: string } | null>(null);
  const statusRequest = useRef<ReturnType<typeof appUpdateStatus> | null>(null);
  const lastCheck = useRef<number | null>(null);
  const checkInFlight = useRef(false);
  const installInFlight = useRef(false);
  const supported = status?.supported === true;

  useEffect(() => {
    if (!desktop) return;
    let active = true;
    statusRequest.current ??= appUpdateStatus();
    void statusRequest.current.then(value => {
      if (active) setStatus(value);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const check = useCallback(async (force = false) => {
    const now = Date.now();
    if (!supported || checkInFlight.current || installInFlight.current) return;
    if (!force && lastCheck.current !== null && now - lastCheck.current < MIN_CHECK_INTERVAL) return;

    lastCheck.current = now;
    checkInFlight.current = true;
    try {
      const update = await checkAppUpdate();
      if (!installInFlight.current) setAvailable(update?.version ?? null);
    } catch {
      // Update checks run in the background, including when the app is offline.
    } finally {
      checkInFlight.current = false;
    }
  }, [supported]);

  useEffect(() => {
    if (!supported) return;
    const checkAutomatically = () => void check();
    checkAutomatically();
    const interval = window.setInterval(checkAutomatically, PERIODIC_CHECK_INTERVAL);
    window.addEventListener('focus', checkAutomatically);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkAutomatically);
    };
  }, [check, supported]);

  const install = useCallback(async () => {
    if (!available || busy || installInFlight.current) return;
    installInFlight.current = true;
    setFailure(null);
    setProgress({ phase: 'downloading', downloadedBytes: 0, totalBytes: null });
    let receivingProgress = true;
    try {
      await installAppUpdate(available, event => {
        if (receivingProgress) setProgress(event);
      });
      setProgress({ phase: 'restarting' });
    } catch (error) {
      installInFlight.current = false;
      setProgress(null);
      setFailure({ version: available, message: errorMessage(error, '更新失败，请重试') });
      // The feed can advance between detection and installation.
      void check(true);
    } finally {
      receivingProgress = false;
    }
  }, [available, busy, check]);

  const dismiss = useCallback(() => setDismissedVersion(available), [available]);

  return {
    supported,
    available: available !== dismissedVersion ? available : null,
    busy,
    installing: progress !== null,
    progress,
    error: failure?.version === available ? failure.message : null,
    install,
    dismiss,
  };
}
