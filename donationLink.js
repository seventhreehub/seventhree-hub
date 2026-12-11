// Keep external fundraising out of store builds until the exact arrangement is reviewed.
const PREVIEW_DONATION_PAGE = 'https://brillay.com/seventhreehub';

export function getPreviewDonationPage(phase3Test, value) {
  if (phase3Test !== '1') return null;
  try {
    const url = new URL((value || PREVIEW_DONATION_PAGE).trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
