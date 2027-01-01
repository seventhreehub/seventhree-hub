export const categories=['General','Rules','Events','Cancellations'];
export function newsExcerpt(post) {
  const body=post.body||'';
  if(post.category==='Cancellations'||(body.length<=190&&body.split('\n').length<=4))return null;
  const preview=Array.from(body.trim()).slice(0,170).join('').split('\n').slice(0,3).join('\n').trimEnd();
  const boundary=preview.search(/\s+\S+$/u);
  const clipped=boundary>100 ? preview.slice(0,boundary) : preview;
  return /[.!?…]$/u.test(clipped) ? clipped : clipped+'…';
}
