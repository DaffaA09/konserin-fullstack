export function frontendUrl(): URL | null {
  const local = process.env.NODE_ENV !== 'production';
  const address =
    process.env.FRONTEND_URL?.trim() || (local ? 'http://localhost:5173' : '');
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.hostname.includes('*') ||
    (!local && loopback) ||
    (url.protocol !== 'https:' &&
      !(local && loopback && url.protocol === 'http:'))
  )
    return null;
  return url;
}
