'use client';

// D67: Cloudflare Turnstile on the anonymous publish step. Site key comes from the build
// (NEXT_PUBLIC_TURNSTILE_SITE_KEY); without it nothing renders and the server (without its
// secret) skips the check. The script is loaded only when the widget is shown.

import React, { useEffect, useRef } from 'react';

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render(
    el: HTMLElement,
    opts: {
      sitekey: string;
      action?: string;
      theme?: 'auto' | 'light' | 'dark';
      language?: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('turnstile script'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

interface TurnstileProps {
  /** Called with a fresh token, or '' when it expired or failed. */
  onToken: (token: string) => void;
  /** Change it to get a new token (a token is single-use). */
  resetKey: number;
  /** Called when the script cannot load (blocked network or extension). */
  onLoadError?: () => void;
}

export const Turnstile: React.FC<TurnstileProps> = ({ onToken, resetKey, onLoadError }) => {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const tokenCb = useRef(onToken);
  const errorCb = useRef(onLoadError);
  useEffect(() => {
    tokenCb.current = onToken;
    errorCb.current = onLoadError;
  });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current) return;
        if (!window.turnstile) {
          errorCb.current?.();
          return;
        }
        widget.current = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action: 'listing',
          theme: 'auto',
          language: 'cs',
          callback: (t) => tokenCb.current(t),
          'expired-callback': () => tokenCb.current(''),
          'error-callback': () => tokenCb.current(''),
        });
      })
      .catch(() => {
        if (!cancelled) errorCb.current?.();
      });
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, []);

  useEffect(() => {
    if (resetKey === 0 || !widget.current || !window.turnstile) return;
    tokenCb.current('');
    window.turnstile.reset(widget.current);
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="min-h-[65px]" />;
};
