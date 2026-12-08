// Phase 0 Security Verification Spec for Neovox Business Firestore Rules
// Verifies the Dirty Dozen attack vectors against firestore.rules invariants.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unverified Email Spoof', target: 'users/u1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-User PII Read', target: 'users/u1 (by u2)', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Workspace Owner Spoofing', target: 'workspaces/w1/sales/s1', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection', target: 'workspaces/w1/branches/b1', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Path ID Poisoning', target: 'workspaces/w1/branches/bad$id', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Oversized String Poisoning', target: 'workspaces/w1/sales/s1', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Timestamp Forgery', target: 'workspaces/w1/sales/s1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-Branch Manager Snooping', target: 'workspaces/w1/sales', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Staff Financial Snooping', target: 'workspaces/w1/customers', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Self-Approved Spend Creation', target: 'workspaces/w1/approvals/a1', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal Approval Tampering', target: 'workspaces/w1/approvals/a1', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket Workspace List Scraping', target: 'workspaces', expected: 'PERMISSION_DENIED' }
];
