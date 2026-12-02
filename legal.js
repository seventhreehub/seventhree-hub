import { SUPPORT_EMAIL } from './theme';

// Plain-English privacy notice and terms shown inside the app.
// NOTE FOR THE OWNER: these describe what the app actually does today.
// Have the Cycle Speedway Federation read them (and confirm the name of the
// organisation responsible for the app) before the app goes into a public store.

export const LEGAL_LAST_UPDATED = '2 December 2026';

export const PRIVACY_SECTIONS = [
  {
    heading: '1. Who we are',
    body:
      'SevenThree Hub is a community app for Cycle Speedway, run by the SevenThree Hub team. ' +
      `Questions about your data: ${SUPPORT_EMAIL}.`,
  },
  {
    heading: '2. What we collect',
    body:
      'Your name and email address; your password (stored securely by our login provider, we cannot read it); ' +
      'the roles and clubs you choose or are approved for; clubs and matches you follow, your result-notification preferences and Going / Not Going replies; ' +
      'posts, comments, photos, marketplace listings and match records you add; ' +
      'your phone\u2019s push-notification address if you allow notifications; and any reports, blocks or suggestions you send us.',
  },
  {
    heading: '3. Why we use it',
    body:
      'To run the app: sign you in, show fixtures and results, manage club membership, let you take part in forums and the marketplace, ' +
      'send alerts you have asked for, and keep the community safe by reviewing reports. ' +
      'We do not sell your data and we do not show adverts.',
  },
  {
    heading: '4. Who can see what',
    body:
      'Your account email address is visible only to app administrators. Marketplace listings and photos are public. ' +
      'Signed-in members can contact sellers through listing comments and see any contact details the seller chooses to provide in the optional contact box. ' +
      'Do not put contact details in public listing text or photos. Your push-notification address is never shown to other members. Your match follows and result-notification preferences are not visible to other members. Approved club logos are public artwork, not private account images. ' +
      'Signed-in members can see names, basic roles and posts. Approved club members can see approved teammates\u2019 club roles and availability for shared events. Authorised club managers can see membership requests for the clubs they manage, and global administrators can review all memberships and availability. ' +
      'Guests can see public club information, fixtures, results, tables and public forum posts without names; ' +
      'club secretary and manager names are public so people can get in touch with clubs.',
  },
  {
    heading: '5. Young people',
    body:
      'Riders under 18 should use the app with a parent or carer\u2019s knowledge. Club officials must have parent or carer ' +
      'consent before posting photos or details of under-18s, in line with Cycle Speedway safeguarding expectations. ' +
      'Report anything that worries you using the Report button or by emailing us.',
  },
  {
    heading: '6. Services we rely on',
    body:
      'Supabase (database, login and photo storage, hosted in the UK/EU); Expo (delivers push notifications); ' +
      'OpenStreetMap Nominatim (suggests addresses when a fixture venue is typed in).',
  },
  {
    heading: '7. Keeping and deleting your data',
    body:
      'We keep your account while you use the app. You can delete your account at any time in Settings \u2192 Profile \u2192 ' +
      'Delete My Account. This removes your profile, posts, comments, listings, availability, memberships, match follows and personal uploaded photos. Approved public club branding is managed separately by the app team. ' +
      'Admin activity logs are kept but your name in them is replaced with \u201CDeleted user\u201D.',
  },
  {
    heading: '8. Your rights',
    body:
      'Under UK GDPR you can ask to see, correct or delete your data, and object to how it is used. ' +
      `Email ${SUPPORT_EMAIL}. You can also complain to the Information Commissioner\u2019s Office (ico.org.uk).`,
  },
];

export const TERMS_SECTIONS = [
  {
    heading: '1. Be a good clubmate',
    body:
      'Be respectful. No harassment, hate, threats, sexual or violent content, spam, scams or anything illegal. ' +
      'Follow Cycle Speedway codes of conduct. We may remove content or accounts that break these rules.',
  },
  {
    heading: '2. Your content',
    body:
      'You are responsible for what you post. Only upload photos you have the right to share, and get consent before ' +
      'posting photos of other people, especially under-18s.',
  },
  {
    heading: '3. Reporting and blocking',
    body:
      'Use the Report button on any post, comment or listing you are concerned about. You can also block a member so you ' +
      `no longer see their content. We review reports promptly. You can contact us at ${SUPPORT_EMAIL}.`,
  },
  {
    heading: '4. Marketplace',
    body:
      'Listings are between members. SevenThree Hub does not handle payments, check items or guarantee sales. ' +
      'Meet safely, inspect items, and be careful with payments.',
  },
  {
    heading: '5. The app',
    body:
      'The app is provided free and as it is, without guarantees. Fixtures and results are entered by club officials and ' +
      'may contain mistakes. We may change or stop the service. These terms may be updated, and we will say when they are.',
  },
];
