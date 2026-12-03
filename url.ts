export const URL = typeof window !== 'undefined' ? window.URL : class {} as unknown as typeof URL;

export function pathToFileURL(path: string): URL {
  // Simple conversion to file URL
  const normalized = path.replace(/\\/g, '/');
  return new URL(`file://${normalized}`);
}

export function fileURLToPath(url: string | URL): string {
  const u = typeof url === 'string' ? new URL(url) : url;
  return u.pathname;
}