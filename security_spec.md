# SpendSense AI — Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner-Only Isolation**: Every user document (`/users/{userId}`) and subcollection record (`accounts`, `transactions`, `budgets`) may only be read or mutated by the authenticated user whose `request.auth.uid == userId` and whose email is verified (`request.auth.token.email_verified == true`).
2. **Master Gate Integrity**: No `Account`, `Transaction`, or `Budget` document can be created, updated, or deleted unless the parent `/users/{userId}` document exists (`exists(/databases/$(database)/documents/users/$(userId))`).
3. **Identity & Immutability**: `ownerId` (or `uid` on UserProfile), `id`, and `createdAt` cannot be spoofed at creation or altered on update.
4. **Strict Schema Enforcement**: Every write must contain exact required keys and no extra shadow keys (`keys().hasAll(...) && keys().hasOnly(...)` on create; `affectedKeys().hasOnly(...)` on update).
5. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Path Variable Hardening**: All document IDs (`userId`, `accountId`, `transactionId`, `budgetId`) must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`) on single-document operations (`get`, `create`, `update`, `delete`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Request with `auth: null` attempting `get` or `create` on `/users/u1/transactions/t1`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting `create` on `/users/u1`.
3. **Cross-Tenant Read/List**: Authenticated user `u2` attempting `get` or `list` on `/users/u1/accounts`.
4. **OwnerId Spoofing on Create**: User `u1` creating `/users/u1/transactions/t1` with `ownerId: "u2"`.
5. **Shadow Field Injection**: User `u1` creating `/users/u1` with an extra field `isAdmin: true`.
6. **Path ID Poisoning**: User `u1` attempting `create` on `/users/u1/accounts/bad$id!with/slash` or a 200-char ID.
7. **Orphaned Subcollection Write**: User `u1` creating `/users/u1/budgets/b1` when `/users/u1` does not exist.
8. **Type / Boundary Poisoning on Update**: User `u1` updating `/users/u1/budgets/b1` with `limit: -500` or a 500-character `category`.
9. **Immutable Field Mutation**: User `u1` updating `/users/u1/transactions/t1` to change `createdAt` or `ownerId`.
10. **Forged Client Timestamp**: User `u1` creating `/users/u1/accounts/a1` with `createdAt` set to a client timestamp different from `request.time`.
11. **Invalid Enum Value**: User `u1` creating `/users/u1/transactions/t1` with `type: "transfer"` instead of `"income"` or `"expense"`.
12. **Blanket User List Scraping**: Authenticated user `u1` attempting `list` on `/users` collection.
