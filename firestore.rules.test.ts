/**
 * Security unit tests verifying Dirty Dozen payloads against Firestore Security Rules.
 * Run with @firebase/rules-unit-testing when Firebase Emulator is available.
 */
export const dirtyDozenPayloads = [
  { name: 'Unauthenticated read', path: '/users/userA', op: 'get', auth: null },
  { name: 'Cross-user PII read', path: '/users/userA', op: 'get', auth: { uid: 'userB', email_verified: true } },
  { name: 'Blanket user list', path: '/users', op: 'list', auth: { uid: 'userA', email_verified: true } },
  { name: 'Identity spoofing on create', path: '/users/userA', op: 'create', auth: { uid: 'userA', email_verified: true }, data: { uid: 'userB' } },
  { name: 'Shadow field injection', path: '/users/userA', op: 'create', auth: { uid: 'userA', email_verified: true }, data: { uid: 'userA', isAdmin: true } },
  { name: 'String length poisoning', path: '/users/userA', op: 'create', auth: { uid: 'userA', email_verified: true }, data: { displayName: 'x'.repeat(200) } },
  { name: 'Immutable createdAt mutation', path: '/users/userA', op: 'update', auth: { uid: 'userA', email_verified: true }, data: { createdAt: '1999-01-01' } },
  { name: 'Negative donation amount', path: '/users/userA/donations/d1', op: 'create', auth: { uid: 'userA', email_verified: true }, data: { amount: -50, source: 'hacked' } },
  { name: 'Unbounded ignoredWords array', path: '/users/userA/ttsSettings/default', op: 'update', auth: { uid: 'userA', email_verified: true }, data: { ignoredWords: Array(60).fill('spam') } },
  { name: 'Spoofed timestamp', path: '/users/userA/alerts/a1', op: 'create', auth: { uid: 'userA', email_verified: true }, data: { createdAt: new Date(0) } },
  { name: 'Unverified email write', path: '/users/userA/alerts/a1', op: 'create', auth: { uid: 'userA', email_verified: false }, data: { title: 'Test' } },
  { name: 'Path variable poisoning', path: '/users/userA/overlayConfigs/invalid_id!@#', op: 'create', auth: { uid: 'userA', email_verified: true }, data: {} },
];
