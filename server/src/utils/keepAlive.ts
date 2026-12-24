import { config } from '../config/index.js';

const buildHealthUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/health')) return trimmed;
  return `${trimmed}/api/v1/health`;
};

const pingServer = async (url: string): Promise<void> => {
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) {
      console.log(`[KeepAlive] Ping OK (${response.status}): ${url}`);
    } else {
      console.warn(`[KeepAlive] Ping returned ${response.status}: ${url}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[KeepAlive] Ping failed for ${url}: ${message}`);
  }
};

export const startKeepAlive = (): NodeJS.Timeout | null => {
  if (!config.keepAlive.enabled) {
    return null;
  }

  const healthUrl = buildHealthUrl(config.keepAlive.url);
  if (!healthUrl) {
    console.log('[KeepAlive] Disabled: no KEEP_ALIVE_URL or RENDER_EXTERNAL_URL set.');
    return null;
  }

  const intervalMinutes = Math.max(1, config.keepAlive.intervalMinutes);
  const intervalMs = intervalMinutes * 60 * 1000;

  console.log(`[KeepAlive] Scheduled every ${intervalMinutes} min -> ${healthUrl}`);

  const timer = setInterval(() => {
    void pingServer(healthUrl);
  }, intervalMs);

  // Do not keep the event loop alive solely for this timer on shutdown
  timer.unref();

  return timer;
};
