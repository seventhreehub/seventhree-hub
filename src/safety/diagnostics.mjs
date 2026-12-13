const clean = value => String(value ?? '').replace(/[\r\n\0]/g, ' ').trim().slice(0, 90);
export function diagnostics({go, configured, version, build, platform, model, os}) {
  const details = [
    ['SevenThree Hub', go ? configured : version || configured],
    ['Environment', go ? 'Expo Go' : 'Installed app'],
    ['Build', go ? null : build],
    ['Platform', platform], ['Device model', model], ['OS version', os],
  ];
  return details.filter(([,value]) => clean(value))
    .map(([key,value]) => key+' · '+clean(value)).join('\n');
}

export function supportDraft(address, details, message='') {
  const body = ['Describe the problem and the steps that led to it', message,
    'Do not include passwords, codes or personal details.', 'Technical information (remove if preferred)', details].join('\n\n');
  return 'mailto:'+address+'?subject='+encodeURIComponent('SevenThree Hub support')+'&body='+encodeURIComponent(body);
}
