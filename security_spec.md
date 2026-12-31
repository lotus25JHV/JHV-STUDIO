# JHV STUDIO — Security Specification (Phase 0)

## 1. Data Invariants
- Only the verified studio admin (`lotusvera55@gmail.com` with `email_verified == true` or UID doc in `/admins/{uid}`) can create, edit, or delete `/projects/{projectId}` and update `/studioConfig/{configId}`.
- Every project document ID matches `^[a-zA-Z0-9_\-]+$` (1–128 chars) and enforces strict key allowlists (`hasAll` + `hasOnly`), size bounds on all strings, safe URLs (`https://`, `http://`, or relative `/src/assets/`), bounded `platforms` array (`<= 6`), and immutable `ownerId` / `createdAt`.
- Public catalog (`projects`, `studioConfig`, `projectFeedback`) contains zero private PII (no emails, phones, or addresses).
- `projectStars/{projectId}_{uid}` is restricted so a user can only read/list/create/delete their own star documents, and create/delete atomically synchronizes `projects/{projectId}.starsCount` via `getAfter()`.
- `projectFeedback` allows verified signed-in users to create feedback tied to an existing `projectId` and matching `authorId == request.auth.uid`, and only the author or admin can delete it.

## 2. The Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated project creation**: anonymous/logged-out write to `/projects/hack-game`.
2. **Non-admin project creation**: verified user `attacker@example.com` tries to create `/projects/fake-app`.
3. **Spoofed admin email**: `email == "lotusvera55@gmail.com"` with `email_verified == false`.
4. **Shadow/ghost field on project**: admin creates project containing extra key `isVerified: true`.
5. **ID poisoning**: projectId `"a".repeat(200)` or containing `"../admin"`.
6. **XSS URL injection**: `downloadUrl: "javascript:alert(1)"`.
7. **Array bloat**: `platforms` array with 50 elements or non-string first element.
8. **Fake timestamp**: `createdAt` set to a client-chosen year 2099 instead of `request.time`.
9. **Immutable field overwrite**: updating `ownerId` or `createdAt` on an existing project.
10. **Non-atomic star spoofing**: incrementing `starsCount` by `+1000` or without creating `projectStars/{projectId}_{uid}`.
11. **Star list scraping**: non-owner running `list` on `/projectStars` without `where('userId', '==', uid)`.
12. **Orphaned feedback**: creating feedback referencing a non-existent `projectId` or spoofed `authorId`.
