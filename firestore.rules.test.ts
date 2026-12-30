/**
 * Security test specification for LiftTracker Firestore rules.
 * Covers the Dirty Dozen payloads defined in security_spec.md.
 * Run against the Firebase Local Emulator Suite when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-user profile read', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Users collection list scrape', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email profile create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Workout ownerId spoofing', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Workout shadow field injection (isAdmin)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Invalid / poisoned document ID', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client-backdated createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Immutable ownerId / createdAt update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value poisoning on workout name (>80 chars)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Exercises array flooding (>40 items)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Completed session update tampering', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user session list query', expected: 'PERMISSION_DENIED' },
] as const;
