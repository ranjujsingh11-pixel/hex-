import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_BUDGETS,
  DEFAULT_TRANSACTIONS,
} from '../data/defaultData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AccountItem,
  BudgetItem,
  TransactionItem,
  UserProfileData,
} from '../types/finance';
import { sanitizeString } from '../utils/formatters';

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'SpendSense User'),
        email: String(data.email || user.email || ''),
        primaryUpi: String(data.primaryUpi || 'aarav@okaxis'),
        monthlyBudget: Number(data.monthlyBudget) || 55000,
        seededDemo: Boolean(data.seededDemo),
      };
    }

    const displayName = sanitizeString(user.displayName || 'SpendSense User', 100) || 'SpendSense User';
    const email = sanitizeString(user.email || 'user@spendsense.ai', 150) || 'user@spendsense.ai';
    const emailPrefix = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24) || 'user';
    const primaryUpi = `${emailPrefix}@okaxis`;

    const newProfile = {
      uid: user.uid,
      displayName,
      email,
      primaryUpi,
      monthlyBudget: 55000,
      seededDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);
    return {
      uid: user.uid,
      displayName,
      email,
      primaryUpi,
      monthlyBudget: 55000,
      seededDemo: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserCollections(
  uid: string,
  callbacks: {
    onProfile: (profile: UserProfileData) => void;
    onAccounts: (accounts: AccountItem[]) => void;
    onTransactions: (transactions: TransactionItem[]) => void;
    onBudgets: (budgets: BudgetItem[]) => void;
    onError: (err: Error) => void;
  }
): () => void {
  const unsubProfile = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        callbacks.onProfile({
          uid,
          displayName: String(d.displayName || 'SpendSense User'),
          email: String(d.email || ''),
          primaryUpi: String(d.primaryUpi || 'aarav@okaxis'),
          monthlyBudget: Number(d.monthlyBudget) || 55000,
          seededDemo: Boolean(d.seededDemo),
        });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      } catch (e) {
        callbacks.onError(e as Error);
      }
    }
  );

  const accountsPath = `users/${uid}/accounts`;
  const unsubAccounts = onSnapshot(
    query(collection(db, accountsPath), where('ownerId', '==', uid), limit(50)),
    (snap) => {
      const items: AccountItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          name: String(data.name || ''),
          kind: (data.kind as AccountItem['kind']) || 'bank',
          lastFour: String(data.lastFour || ''),
          subtitle: String(data.subtitle || ''),
          balance: Number(data.balance) || 0,
          isPrimary: Boolean(data.isPrimary),
          icon: String(data.icon || 'account_balance'),
        };
      });
      callbacks.onAccounts(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, accountsPath);
      } catch (e) {
        callbacks.onError(e as Error);
      }
    }
  );

  const txPath = `users/${uid}/transactions`;
  const unsubTx = onSnapshot(
    query(collection(db, txPath), where('ownerId', '==', uid), limit(200)),
    (snap) => {
      const items: TransactionItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          title: String(data.title || ''),
          amount: Number(data.amount) || 0,
          type: (data.type as 'income' | 'expense') || 'expense',
          category: (data.category as TransactionItem['category']) || 'Other Expenses',
          method: String(data.method || 'UPI'),
          icon: String(data.icon || 'receipt_long'),
          occurredAt: String(data.occurredAt || '2026-12-10 12:00'),
          dayOfMonth: Number(data.dayOfMonth) || 10,
          monthKey: String(data.monthKey || '2026-12'),
          accountId: String(data.accountId || ''),
        };
      });
      callbacks.onTransactions(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, txPath);
      } catch (e) {
        callbacks.onError(e as Error);
      }
    }
  );

  const budgetsPath = `users/${uid}/budgets`;
  const unsubBudgets = onSnapshot(
    query(collection(db, budgetsPath), where('ownerId', '==', uid), limit(20)),
    (snap) => {
      const items: BudgetItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: uid,
            category: (data.category as BudgetItem['category']) || 'Other Expenses',
            limit: Number(data.limit) || 5000,
            icon: String(data.icon || 'category'),
            accent: (data.accent as BudgetItem['accent']) || 'cyan',
            order: Number(data.order) || 0,
          };
        })
        .sort((a, b) => a.order - b.order);
      callbacks.onBudgets(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, budgetsPath);
      } catch (e) {
        callbacks.onError(e as Error);
      }
    }
  );

  return () => {
    unsubProfile();
    unsubAccounts();
    unsubTx();
    unsubBudgets();
  };
}

export async function seedSampleLedgerForUser(uid: string): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && userSnap.data().seededDemo === true) {
      return;
    }

    const batch = writeBatch(db);
    for (const acc of DEFAULT_ACCOUNTS) {
      const ref = doc(db, 'users', uid, 'accounts', acc.id);
      batch.set(ref, {
        ...acc,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const bud of DEFAULT_BUDGETS) {
      const ref = doc(db, 'users', uid, 'budgets', bud.id);
      batch.set(ref, {
        ...bud,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const tx of DEFAULT_TRANSACTIONS) {
      const ref = doc(db, 'users', uid, 'transactions', tx.id);
      batch.set(ref, {
        ...tx,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(userRef, {
      seededDemo: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function createTransactionInFirestore(
  uid: string,
  tx: TransactionItem,
  account?: AccountItem
): Promise<void> {
  const path = `users/${uid}/transactions/${tx.id}`;
  try {
    const batch = writeBatch(db);
    const txRef = doc(db, 'users', uid, 'transactions', tx.id);
    batch.set(txRef, {
      id: tx.id,
      ownerId: uid,
      title: sanitizeString(tx.title, 80),
      amount: Math.max(1, Math.min(100000000, tx.amount)),
      type: tx.type,
      category: tx.category,
      method: sanitizeString(tx.method, 30),
      icon: sanitizeString(tx.icon, 40),
      occurredAt: sanitizeString(tx.occurredAt, 40),
      dayOfMonth: Math.max(1, Math.min(31, Math.round(tx.dayOfMonth))),
      monthKey: tx.monthKey,
      accountId: sanitizeString(tx.accountId, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (account) {
      const delta = tx.type === 'income' ? tx.amount : -tx.amount;
      const accRef = doc(db, 'users', uid, 'accounts', account.id);
      batch.update(accRef, {
        balance: Number((account.balance + delta).toFixed(2)),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTransactionInFirestore(
  uid: string,
  tx: TransactionItem,
  account?: AccountItem
): Promise<void> {
  const path = `users/${uid}/transactions/${tx.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'transactions', tx.id));
    if (account) {
      const reverseDelta = tx.type === 'income' ? -tx.amount : tx.amount;
      batch.update(doc(db, 'users', uid, 'accounts', account.id), {
        balance: Number((account.balance + reverseDelta).toFixed(2)),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAccountInFirestore(
  uid: string,
  account: AccountItem
): Promise<void> {
  const path = `users/${uid}/accounts/${account.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'accounts', account.id), {
      id: account.id,
      ownerId: uid,
      name: sanitizeString(account.name, 60),
      kind: account.kind,
      lastFour: sanitizeString(account.lastFour, 10),
      subtitle: sanitizeString(account.subtitle, 60),
      balance: account.balance,
      isPrimary: account.isPrimary,
      icon: sanitizeString(account.icon, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountBalanceInFirestore(
  uid: string,
  accountId: string,
  balance: number
): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'accounts', accountId), {
      balance,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccountInFirestore(
  uid: string,
  accountId: string
): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateBudgetLimitInFirestore(
  uid: string,
  budget: BudgetItem,
  newLimit: number
): Promise<void> {
  const path = `users/${uid}/budgets/${budget.id}`;
  try {
    const ref = doc(db, 'users', uid, 'budgets', budget.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        limit: Math.max(1, newLimit),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...budget,
        ownerId: uid,
        limit: Math.max(1, newLimit),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserProfileSettings(
  uid: string,
  updates: { primaryUpi?: string; monthlyBudget?: number }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.primaryUpi === 'string') {
      payload.primaryUpi = sanitizeString(updates.primaryUpi, 80);
    }
    if (typeof updates.monthlyBudget === 'number' && updates.monthlyBudget > 0) {
      payload.monthlyBudget = updates.monthlyBudget;
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
