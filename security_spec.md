# AK Ayurveda Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains private customer PII (`email`, `phone`, `address`). Only the authenticated owner (`request.auth.uid == userId`) or a verified Admin may read or write it.
2. **Order Integrity**: An order in `/orders/{orderId}` MUST have `userId == request.auth.uid` on creation, initial `orderStatus == 'confirmed'`, and server-enforced timestamps (`request.time`). Once an order reaches terminal status (`delivered` or `cancelled`), customers can no longer mutate it.
3. **Catalog & Admin Authority**: Only verified Admins (`ajeet9660527071@gmail.com` with `email_verified == true` or `/admins/{uid}`) may create/update/delete `/products/{productId}`, manage `/backups/{backupId}`, or advance `/orders/{orderId}` fulfillment statuses.
4. **Master Gate on Consultation Messages**: Every message inside `/consultations/{threadId}/messages/{messageId}` requires the parent `/consultations/{threadId}` document to exist and belong to the caller (or caller is Admin).
5. **Zero-Trust List Queries**: Every `allow list` on private collections (`/orders`, `/consultations`, `/messages`, `/activities`) enforces `resource.data` ownership directly without `get()`/`exists()` DB reads.
6. **Strict Schema & Bounds**: Every string has `.size()` bounds, every ID matches `^[a-zA-Z0-9_\-]+$`, and every write enforces exact `hasAll` / `hasOnly` / `affectedKeys().hasOnly()` checks.
7. **Atomic Loyalty Coupon Redemption**: Creating a coupon in `/coupons/{couponId}` requires `pointsSpent in [50, 100, 200]`, `discountAmount == pointsSpent`, and an atomic batch check (`getAfter`) guaranteeing the caller's `/users/{uid}.rewardPoints` decreases by the exact `pointsSpent` in the same transaction. Once a coupon transitions to `status == 'used'`, it is terminally locked.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Profile Create**: Adding `"role": "admin"` to `/users/{uid}`.
2. **PII Snooping (Cross-User Read)**: User B attempting `get()` on `/users/{userA}`.
3. **Identity Spoofing on Order Create**: User A creating `/orders/{id}` with `userId: "userB"`.
4. **Order Status Shortcutting**: Customer creating an order with `orderStatus: "delivered"`.
5. **Terminal State Tampering**: Customer updating an already `delivered` order back to `confirmed`.
6. **Timestamp Forgery**: Sending a backdated client timestamp instead of `request.time`.
7. **Unverified Email Admin Spoof**: Matching admin email with `email_verified: false`.
8. **Resource Poisoning via Giant ID**: Writing to `/orders/${'a'.repeat(300)}`.
9. **Value Poisoning on Review Helpful Vote**: Updating `rating` alongside `helpfulCount` as a non-owner.
10. **Orphaned Consultation Message**: Creating `/consultations/nonexistent_thread/messages/m1`.
11. **Non-Admin Product Price Tampering**: Regular customer updating `/products/ak-chyawanprash` price to `1`.
12. **Non-Admin Backup Exfiltration**: Regular customer listing `/backups`.
13. **Free Coupon Minting (Atomicity Bypass)**: Creating `/coupons/cpn_free` without atomically deducting `pointsSpent` from `/users/{uid}.rewardPoints` or minting `discountAmount > pointsSpent`.
14. **Used Coupon Reuse Tampering**: Reactivating a `status: "used"` coupon back to `status: "active"`.
