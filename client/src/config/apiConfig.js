const DEFAULT_PROD_BACKEND = 'https://findit-2mhz.onrender.com';

/**
 * Resolves the backend API base URL cleanly:
 * - In local Vite dev (`npm run dev`), defaults to `/api` (proxied to localhost:5000).
 * - In production builds (Vercel), uses `VITE_API_URL` (normalizing trailing `/api`),
 *   falling back to the Render backend URL if `VITE_API_URL` is not explicitly set.
 */
function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

  if (configured) {
    return configured.endsWith('/api') ? configured : `${configured}/api`;
  }

  if (import.meta.env.PROD) {
    return `${DEFAULT_PROD_BACKEND}/api`;
  }

  return '/api';
}

export const API_BASE_URL = resolveApiBase();
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');
