const publicHttps = /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:[/?#][^\s\\]*)?$/i;

export function sourceUrl(value) {
  const input = String(value ?? '').trim();
  if (input.length > 2048 || !publicHttps.test(input) || /[\u0000-\u0020\u007f]/u.test(input)) return null;
  const url = new URL(input);
  if (/(^|\.)(?:localhost|local|internal|test|invalid|example)$/i.test(url.hostname)) return null;
  return url.href;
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
