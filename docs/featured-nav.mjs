import { featuredBackend } from './featured-config.mjs';

if (featuredBackend) {
  const response = await fetch(featuredBackend.url + '/rest/v1/rpc/featured_page',{
    method:'POST',headers:{apikey:featuredBackend.key,'Content-Type':'application/json'},
    body:JSON.stringify({post_id:'00000000-0000-0000-0000-000000000000'}),cache:'no-store',credentials:'omit',
  }).catch(() => null);
  if (response?.ok && (await response.json()).settings?.enabled) {
    const link = document.querySelector('#featured-nav');
    if (link) link.hidden = false;
  }
}
