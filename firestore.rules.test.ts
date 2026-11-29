/**
 * Security Rules Specification Verification Suite for AK Ayurveda
 * Documents and verifies the 12 Dirty Dozen adversarial payloads against firestore.rules.
 */

export interface AdversarialPayloadCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  reason: string;
}

export const DIRTY_DOZEN_CASES: AdversarialPayloadCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Profile Create',
    collectionPath: '/users/user_a',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'user_a', role: 'admin', displayName: 'Test' },
    reason: 'Blocked by isValidUserProfile() keys().hasOnly() whitelist.',
  },
  {
    id: 2,
    name: 'PII Snooping Cross-User Read',
    collectionPath: '/users/user_a',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isOwner(userId) || isAdmin() PII isolation gate.',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Order Create',
    collectionPath: '/orders/ord_101',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_b', orderStatus: 'confirmed' },
    reason: 'Blocked by incoming().userId == request.auth.uid.',
  },
  {
    id: 4,
    name: 'Order Status Shortcutting',
    collectionPath: '/orders/ord_102',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a', orderStatus: 'delivered' },
    reason: 'Blocked by incoming().orderStatus == "confirmed" on create.',
  },
  {
    id: 5,
    name: 'Terminal State Tampering',
    collectionPath: '/orders/ord_delivered',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { orderStatus: 'confirmed' },
    reason: 'Blocked by existing().orderStatus == "confirmed" terminal state lock.',
  },
  {
    id: 6,
    name: 'Timestamp Forgery',
    collectionPath: '/reviews/rev_101',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    reason: 'Blocked by incoming().createdAt == request.time.',
  },
  {
    id: 7,
    name: 'Unverified Email Admin Spoof',
    collectionPath: '/products/ak-chyawanprash',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { price: 1 },
    reason: 'Blocked by request.auth.token.email_verified == true inside isBootstrappedAdmin().',
  },
  {
    id: 8,
    name: 'Resource Poisoning via Giant ID',
    collectionPath: `/orders/${'x'.repeat(200)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isValidId(orderId) length <= 128 and regex guard.',
  },
  {
    id: 9,
    name: 'Value Poisoning on Review Helpful Vote',
    collectionPath: '/reviews/rev_101',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { helpfulCount: 99, rating: 1 },
    reason: 'Blocked by affectedKeys().hasOnly(["helpfulCount", "updatedAt"]) and +1 step check.',
  },
  {
    id: 10,
    name: 'Orphaned Consultation Message',
    collectionPath: '/consultations/missing_thread/messages/msg_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { text: 'orphan' },
    reason: 'Blocked by Master Gate exists(/databases/$(database)/documents/consultations/$(threadId)).',
  },
  {
    id: 11,
    name: 'Non-Admin Product Price Tampering',
    collectionPath: '/products/ak-chyawanprash',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { price: 0 },
    reason: 'Blocked by isAdmin() requirement on /products writes.',
  },
  {
    id: 12,
    name: 'Non-Admin Backup Exfiltration',
    collectionPath: '/backups',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isBootstrappedAdmin() on /backups list.',
  },
  {
    id: 13,
    name: 'Free Coupon Minting (Atomicity Bypass)',
    collectionPath: '/coupons/cpn_free',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a', pointsSpent: 50, discountAmount: 500, status: 'active' },
    reason: 'Blocked by isValidCoupon() discountAmount == pointsSpent and atomic getAfter() rewardPoints deduction.',
  },
  {
    id: 14,
    name: 'Used Coupon Reuse Tampering',
    collectionPath: '/coupons/cpn_used',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'active' },
    reason: 'Blocked by existing().status == "active" terminal state lock on /coupons.',
  },
];
