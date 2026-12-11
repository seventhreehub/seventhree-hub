export function dateLabel(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value || '';
}

export function dateTimeLabel(value, zone, withTime = false) {
  const instant = new Date(value);
  if (!value || !Number.isFinite(+instant)) return '';
  const fields = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
    ...(withTime ? {hour:'2-digit',minute:'2-digit',hourCycle:'h23'} : {}),
  }).formatToParts(instant).map(part=>[part.type,part.value]));
  return [fields.day,fields.month,fields.year].join('-') +
    (withTime ? ' · '+fields.hour+':'+fields.minute : '');
}
