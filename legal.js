import { SUPPORT_EMAIL } from './theme';

// Candidate wording. Controller, purposes, transfers and retention still need approval.
export const LEGAL_LAST_UPDATED = '24 December 2026 · draft';

export const PRIVACY_SECTIONS = [
  {
    heading: 'Who can use SevenThree',
    body:
      'Version 1.0 accounts are for eligible adults aged 18 and over. Registration may be closed or invitation only. Guests can follow public sport without registering. For privacy, safety, access or deletion help contact ' +
      SUPPORT_EMAIL,
  },
  {
    heading: 'Accounts and devices',
    body: 'Our login provider processes your email, password and session information. We use your name, adult declaration, club roles, permissions, account status and invitation details to manage access. This build stores encrypted session information and may keep encrypted unfinished scores on your device. Keep your device locked and sign out before sharing it.',
  },
  {
    heading: 'Who sees what',
    body: 'Public information can include officials’ names, clubs, fixtures, results and sporting names. Eligible members may see names and roles. Shared club activities can show membership and availability to approved teammates and authorised officials. Membership requests and administration records are restricted by role.',
  },
  {
    heading: 'My Hub',
    body: 'Personal Bests, visit history, timing methods and notes are private account data. Linked competition results may also form part of public sporting records. Sharing a summary takes a copy outside the app. Check the preview before sharing.',
  },
  {
    heading: 'Community and Marketplace',
    body: 'When enabled, eligible adults may see listings, comments and discussions. Club discussions have membership checks. Seller contact details entered in the contact box may be visible to eligible buyers. Leave out personal details from posts, listing descriptions and photos.',
  },
  {
    heading: 'Photos and official records',
    body: 'Submitted photos may be processed to reduce file size and remove metadata. Authorised reviewers can inspect them. Restricted photos require permission to retrieve. Withdrawal cannot erase downloaded copies. Public club logos and older published images may still be accessible elsewhere. Scoresheets and match photos are managed against fixtures and may require redaction before removal. Only submit authorised material. Never include private details about children.',
  },
  {
    heading: 'Reports and safety',
    body: 'We use reports, blocks, restricted case records and decision history to investigate concerns, manage appeals and enforce restrictions. Safeguarding matters require authorised review. Suspensions and bans may involve keeping limited enforcement evidence. Report concerns in the app or contact support. Contact emergency services if someone is in immediate danger.',
  },
  {
    heading: 'Services and international use',
    body: 'Supabase provides login, database and storage. Alerts can use device identifiers, notification preferences, Expo and platform services. Test delivery is simulated. Map searches can send venue queries to external providers. Opening third-party content may share device and network information with its provider. Processing may take place outside your country.',
  },
  {
    heading: 'Deletion and retention',
    body: 'Use Settings → Profile → Delete My Account or contact support. Deletion covers the login, personal profile, private journal and personal uploads. If cleanup is interrupted or an old attachment is part of a match record, support may need to complete the request. Sporting results, safety evidence and audit history may remain separately, with identifying information removed where appropriate. Backup copies may persist. Retention and international arrangements are subject to review.',
  },
  {
    heading: 'Your choices',
    body: 'Contact support about access, correction, restriction, objection or deletion. Rights vary by jurisdiction. You can contact your local data protection authority, including the Information Commissioner’s Office in the UK.',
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
