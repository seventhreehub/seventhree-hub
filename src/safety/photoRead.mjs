// functions-js 2.119 parses image/jpeg as text. Preserve the binary payload.
// The origin and publishable key come only from the checked build configuration.
/**
 * @param {string} origin
 * @param {string} key
 * @param {string} token
 * @param {{asset?:string,caseTicket?:string,official?:boolean,review?:boolean}} photo
 * @param {AbortSignal} signal
 * @param {typeof fetch} request
 */
export async function readPhoto(origin, key, token, photo, signal, request = fetch) {
  const headers = new Headers({ Authorization: 'Bearer ' + token, apikey: key, Accept: 'image/jpeg' });
  if (!token || (!photo.asset && !photo.caseTicket)) return null;
  if (photo.caseTicket) headers.set('case-ticket', photo.caseTicket);
  else if (photo.asset) {
    headers.set('asset', photo.asset);
    if (photo.official) headers.set('purpose', 'official');
    else if (photo.review) headers.set('purpose', 'queue');
  }
  const response = await request(origin + '/functions/v1/reviewed-media', {
    method: 'POST',
    headers,
    signal,
    cache: 'no-store',
    redirect: 'error',
  });
  if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/jpeg') return null;
  const blob = await response.blob();
  return blob.size > 0 && blob.size <= (photo.official || photo.caseTicket ? 5 : 1) * 1048576 ? blob : null;
}
