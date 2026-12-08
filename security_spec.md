# Neovox Business Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: User profiles (`/users/{userId}`) contain personal email addresses and may only be read or written by the authenticated verified owner (`request.auth.uid == userId`).
2. **Workspace Sovereignty**: Every subcollection record (`branches`, `sales`, `staff`, `tasks`, `customers`, `inventory`, `approvals`) belongs to a valid `/workspaces/{workspaceId}` and must match the parent workspace's `ownerId`.
3. **Role-Based Access Control (RBAC)**:
   - **CEO (`ownerId == request.auth.uid`)**: Full read/write access across all branches and records in their workspace.
   - **Branch Manager (`managerUid == request.auth.uid`)**: Restricted to records matching their assigned `managerUid`; blocked from listing or viewing other branches.
   - **Staff (`assigneeUid` / `requesterUid`)**: Restricted to viewing and completing their own assigned tasks (`tasks`) and creating/viewing their own spend approval requests (`approvals`). Blocked from reading `sales`, `customers`, or company financial totals.
4. **Immutable Ownership & Temporal Integrity**: `ownerId`, `recordedByUid`, `requesterUid`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once a `SpendApproval` reaches `'approved'` or `'declined'`, non-CEO users cannot alter its status or amount.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Email Spoof**: Write to `/users/u1` with `email_verified: false` -> `PERMISSION_DENIED`.
2. **Cross-User PII Read**: Authenticated user `u2` reads `/users/u1` -> `PERMISSION_DENIED`.
3. **Workspace Owner Spoofing**: User `u2` creates a `/workspaces/w1/sales/s1` setting `ownerId: "u1"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Create a branch with an extra undocumented key `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Create `/workspaces/w1/branches/bad$id..123` violating `^[a-zA-Z0-9_\-]+$` -> `PERMISSION_DENIED`.
6. **1MB String Denial-of-Wallet**: Create a sale with `productName` of 5,000 characters -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Create a sale with backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
8. **Branch Manager Cross-Branch Snooping**: Manager of Branch A queries `/workspaces/w1/sales` for Branch B -> `PERMISSION_DENIED`.
9. **Staff Financial Snooping**: Staff member lists `/workspaces/w1/sales` or `/workspaces/w1/customers` -> `PERMISSION_DENIED`.
10. **Self-Approving Spend Request**: Staff member creates an approval with `status: "approved"` directly -> `PERMISSION_DENIED`.
11. **Terminal State Tampering**: Manager tries to update an `'approved'` spend request back to `'pending_ceo'` -> `PERMISSION_DENIED`.
12. **Blanket Unfiltered List**: Any user runs an unconstrained `collectionGroup` or unfiltered `list` on `/workspaces` -> `PERMISSION_DENIED`.
