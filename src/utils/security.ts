import { createLogger } from './logger';

const log = createLogger('Security');

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Redirect to HTTPS in production if the page is loaded over HTTP. */
export function enforceHttps(): void {
  if (
    import.meta.env.PROD &&
    window.location.protocol === 'http:' &&
    !LOOPBACK_HOSTS.has(window.location.hostname)
  ) {
    log.warn('Insecure HTTP detected in production — redirecting to HTTPS');
    window.location.replace(
      window.location.href.replace(/^http:/, 'https:'),
    );
  }
}
