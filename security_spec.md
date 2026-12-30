# LiftTracker Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`workouts`, `customExercises`, `sessions`) is readable and writable exclusively by the verified authenticated user whose `request.auth.uid == userId`.
2. **PII Isolation**: User email is stored solely in `/users/{userId}`. Collection `list` on `/users` is strictly denied (`allow list: if false`).
3. **Master Gate**: Subcollection writes (`workouts`, `customExercises`, `sessions`) require the parent `/users/{userId}` document to exist.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot change after creation. Server timestamp integrity (`request.time`) is enforced on `createdAt`, `updatedAt`, and `completedAt`.
5. **Terminal Session Immutability**: Once a completed `WorkoutSession` is created, it cannot be modified (`allow update: if false`); the owner may delete it from their history.
6. **Bounded Payloads**: All strings, numeric ranges, IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and arrays (`exercises.size() <= 40`) are strictly bounded.
7. **No Shadow Fields**: Strict `hasAll` + `hasOnly` checks on `create` and `affectedKeys().hasOnly(...)` on `update`.

## 2. The "Dirty Dozen" Attack Payloads

1. **Cross-user profile read**: User B attempts `get /users/userA`. Expected: `PERMISSION_DENIED`.
2. **Users collection scrape**: User A attempts `list /users`. Expected: `PERMISSION_DENIED`.
3. **Unverified email write**: User with `email_verified: false` creates `/users/{uid}`. Expected: `PERMISSION_DENIED`.
4. **Identity spoofing on create**: User A creates `/users/userA/workouts/w1` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **Shadow / ghost field injection**: User A creates `/users/userA/workouts/w1` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **ID poisoning**: User A creates `/users/userA/workouts/bad!id$123` or 200-char ID. Expected: `PERMISSION_DENIED`.
7. **Timestamp spoofing**: User A creates workout with backdated client `createdAt`. Expected: `PERMISSION_DENIED`.
8. **Immutable field mutation**: User A updates workout changing `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
9. **Value poisoning on update**: User A updates workout `name` to a 500-char string or integer. Expected: `PERMISSION_DENIED`.
10. **Array flooding**: User A creates workout with 45 items in `exercises` (exceeds max 40). Expected: `PERMISSION_DENIED`.
11. **Session tampering**: User A attempts `update` on completed `/users/userA/sessions/s1`. Expected: `PERMISSION_DENIED`.
12. **Cross-user session list**: User B attempts `list /users/userA/sessions`. Expected: `PERMISSION_DENIED`.
