// Adapted from shadcn/ui's Sonner component. See LICENSE in this directory.
import type { CSSProperties } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster(props: ToasterProps) {
  return <Sonner theme="system" className="toaster" style={{
    '--normal-bg': 'var(--surface)',
    '--normal-text': 'var(--text)',
    '--normal-border': 'var(--border)',
    '--border-radius': '10px',
  } as CSSProperties} {...props}/>;
}
