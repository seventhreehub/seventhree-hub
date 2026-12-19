const publicWebsite = /^https?:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:[/?#][^\s\\]*)?$/i;

export function websiteUrl(value) {
  const raw = String(value ?? '').trim();
  const input = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
  if (input.length > 2048 || !publicWebsite.test(input) || /%(?![0-9a-f]{2})/i.test(input) || /[\u0000-\u0020\u007f]/u.test(input)) return null;
  let url;
  try { url = new URL(input); } catch { return null; }
  if (url.hostname.length > 253 || url.href.length > 2048) return null;
  if (/(^|\.)(?:localhost|local|internal|test|invalid|example)$/i.test(url.hostname)) return null;
  return url.href;
}

// Official resources and embedded providers require secure transport.
export function sourceUrl(value) {
  const url = websiteUrl(value);
  return url?.startsWith('https://') ? url : null;
}

export function optionalDate(value) {
  const input = String(value ?? '').trim();
  if (!input) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input) || input.startsWith('0000')) throw new Error('Use a date in YYYY-MM-DD format.');
  const date = new Date(input + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== input) {
    throw new Error('Enter a valid calendar date.');
  }
  return input;
}
