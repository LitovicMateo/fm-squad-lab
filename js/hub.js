/* Sends uncaught browser errors to Project Hub. Loaded first, so it also sees
   errors thrown while the other scripts load. Does nothing without a key, and
   nothing on localhost or file:// so local work stays out of the hub.
   The key is public by design: anyone can read it in this file, and all it
   allows is sending error reports, which the hub rate-limits. */
{
  const HUB_INGEST_URL = 'https://project-hub-xi-smoky.vercel.app/api/ingest';
  const HUB_INGEST_KEY = 'hub_HJgIzvyrw9OmoD-5APYkfW4Zoj8S7hCM';
  const MAX_PER_PAGE = 10;

  const local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const environment = location.hostname.endsWith('github.io') ? 'production' : 'development';
  const seen = new Set();
  let sent = 0;

  // Origin and path only: the query and hash can hold personal data.
  const clean = url => {
    try { const u = new URL(url, location.href); return u.origin + u.pathname; } catch { return undefined; }
  };

  const report = (message, stack, context) => {
    if (!HUB_INGEST_KEY || local || sent >= MAX_PER_PAGE) return;
    message = String(message || 'Unknown error').slice(0, 1000);
    if (seen.has(message)) return;
    seen.add(message);
    sent++;
    const body = JSON.stringify({
      message, stack: stack ? String(stack).slice(0, 8000) : undefined,
      level: 'error', source: 'web', environment, url: clean(location.href),
      context: {...context, userAgent: navigator.userAgent},
    });
    const target = `${HUB_INGEST_URL}?key=${encodeURIComponent(HUB_INGEST_KEY)}`;
    try {
      if (!navigator.sendBeacon?.(target, body)) fetch(target, {method: 'POST', body, keepalive: true}).catch(() => {});
    } catch { /* never let reporting break the app */ }
  };

  addEventListener('error', e => {
    // Errors from browser extensions and cross-origin scripts carry no useful detail.
    if (e.filename && !e.filename.startsWith(location.origin)) return;
    if (e.message === 'Script error.') return;
    report(e.message, e.error?.stack, {kind: 'error', filename: clean(e.filename), line: e.lineno, column: e.colno});
  });
  addEventListener('unhandledrejection', e => {
    const r = e.reason;
    report(r?.message ?? r, r?.stack, {kind: 'unhandledrejection'});
  });
}
