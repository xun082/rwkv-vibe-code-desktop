import { useEffect, useRef } from 'react';
import { Download, LoaderCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import type { useAppUpdate } from '../hooks/use-app-update';
import { Button } from './ui/button';
import { Toaster } from './ui/sonner';
import '../app-update.css';

type UpdateState = ReturnType<typeof useAppUpdate>;
const TOAST_ID = 'app-update';

function progressText(progress: NonNullable<UpdateState['progress']>) {
  switch (progress.phase) {
    case 'downloading': {
      if (!progress.totalBytes) return '正在下载更新…';
      const percent = Math.min(100, Math.floor(progress.downloadedBytes * 100 / progress.totalBytes));
      return `正在下载更新 ${percent}%`;
    }
    case 'verifying': return '正在校验更新…';
    case 'installing': return '正在安装更新…';
    case 'restarting': return '正在重启…';
  }
}

export default function AppUpdate({ updater }: { updater: UpdateState }) {
  const { supported, available, busy, progress, error, install, dismiss } = updater;
  const shown = useRef(false);

  useEffect(() => {
    if (!available) {
      if (shown.current) toast.dismiss(TOAST_ID);
      shown.current = false;
      return;
    }

    shown.current = true;
    toast.custom(() => (
      <div className="app-update-toast">
        {progress ? <LoaderCircle size={18} className="spin" aria-hidden="true"/> : <Download size={18} aria-hidden="true"/>}
        <div className="app-update-content">
          <strong>{progress ? `正在更新至 v${available}` : `发现新版本 v${available}`}</strong>
          {progress && <p>{progressText(progress)}</p>}
          {!progress && busy && <p>当前任务完成后即可更新</p>}
          {!progress && error && <p className="app-update-error">{error}</p>}
          {!progress && <Button type="button" disabled={busy} onClick={install}>
            {error ? '重试更新' : '立即更新'}
          </Button>}
        </div>
        {!progress && <Button type="button" variant="outline" size="icon-sm" className="app-update-close"
          onClick={dismiss} aria-label="关闭更新提示"><X size={15} aria-hidden="true"/></Button>}
      </div>
    ), { id: TOAST_ID, duration: Infinity, dismissible: !progress, onDismiss: dismiss });
  }, [available, busy, progress, error, install, dismiss]);

  useEffect(() => () => { if (shown.current) toast.dismiss(TOAST_ID); }, []);

  return supported ? <Toaster position="top-right" offset={{ top: 68, right: 16 }}
    mobileOffset={{ top: 68, left: 12, right: 12 }} containerAriaLabel="应用更新通知"/> : null;
}
