import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { app, auth, firestoreDatabaseId } from '../firebase';
import { createInitialDataset, type WorkspaceDataset } from '../data/seedData';

const db = getFirestore(app, firestoreDatabaseId);
import type {
  Branch,
  CurrencyCode,
  Customer,
  InventoryItem,
  MeetingRecord,
  PlanTier,
  ReceiptRecord,
  Sale,
  SpendApproval,
  StaffMember,
  StaffTask,
  UserProfileRecord,
  Workspace,
  WorkspaceMode,
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function ensureUserWorkspace(params: {
  uid: string;
  email: string;
  displayName: string;
  businessName?: string;
  businessType?: string;
  country?: string;
  currency?: CurrencyCode;
}): Promise<string> {
  const userPath = `users/${params.uid}`;
  let currentPath = userPath;
  try {
    currentPath = 'workspaces';
    const workspacesRef = collection(db, 'workspaces');
    const q = query(workspacesRef, where('ownerId', '==', params.uid), limit(1));
    const existingSnap = await getDocs(q);

    const userRef = doc(db, 'users', params.uid);
    const safeDisplayName = (params.displayName || 'Business Owner').slice(0, 100);

    const syncUserProfile = async (wsId: string, swallowError: boolean) => {
      currentPath = userPath;
      try {
        const existingUserSnap = await getDoc(userRef).catch(() => null);
        if (existingUserSnap && existingUserSnap.exists()) {
          const existingData = existingUserSnap.data() || {};
          const patch: Record<string, unknown> = {
            displayName: safeDisplayName,
            activeWorkspaceId: wsId,
            updatedAt: serverTimestamp(),
          };
          if (!existingData.uid) patch.uid = params.uid;
          if (!existingData.email) patch.email = params.email.slice(0, 160);
          if (!existingData.createdAt) patch.createdAt = serverTimestamp();
          await updateDoc(userRef, patch);
        } else {
          await setDoc(userRef, {
            uid: params.uid,
            email: params.email.slice(0, 160),
            displayName: safeDisplayName,
            activeWorkspaceId: wsId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (!swallowError) throw err;
      }
    };

    if (!existingSnap.empty) {
      const wsId = existingSnap.docs[0].id;
      await syncUserProfile(wsId, true);
      return wsId;
    }

    const wsRef = doc(collection(db, 'workspaces'));
    const wsId = wsRef.id;
    const seed = createInitialDataset({
      ownerId: params.uid,
      workspaceId: wsId,
      name: params.businessName || `${params.displayName || 'Global'} Business Group`,
      businessType: params.businessType || 'General Business',
      country: params.country || 'Worldwide',
      currency: params.currency || 'USD',
      mode: 'smb',
    });

    // Step 1: Create workspace root first so subcollection Master Gate rules can verify exists()
    currentPath = `workspaces/${wsId}`;
    await setDoc(wsRef, {
      ownerId: params.uid,
      name: seed.workspace.name.slice(0, 120),
      businessType: seed.workspace.businessType.slice(0, 60),
      mode: seed.workspace.mode,
      baseCurrency: seed.workspace.baseCurrency,
      plan: seed.workspace.plan,
      country: seed.workspace.country.slice(0, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await syncUserProfile(wsId, false);

    // Step 2: Batch seed branches, sales, staff, tasks, customers, inventory, approvals
    const batch = writeBatch(db);
    for (const b of seed.branches) {
      batch.set(doc(db, `workspaces/${wsId}/branches`, b.id), {
        ownerId: params.uid,
        managerUid: b.managerUid || '',
        managerEmail: b.managerEmail || '',
        managerName: b.managerName.slice(0, 100),
        name: b.name.slice(0, 100),
        city: b.city.slice(0, 80),
        country: b.country.slice(0, 80),
        timezone: b.timezone.slice(0, 64),
        todaySalesUsd: b.todaySalesUsd,
        monthlySalesUsd: b.monthlySalesUsd,
        previousMonthSalesUsd: b.previousMonthSalesUsd,
        staffWorkingCount: b.staffWorkingCount,
        owingTotalUsd: b.owingTotalUsd,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const s of seed.sales) {
      batch.set(doc(db, `workspaces/${wsId}/sales`, s.id), {
        ownerId: params.uid,
        managerUid: s.managerUid || '',
        branchId: s.branchId,
        productName: s.productName.slice(0, 140),
        amountUsd: s.amountUsd,
        customerName: s.customerName.slice(0, 100),
        paymentMethod: s.paymentMethod,
        recordedByUid: params.uid,
        createdAt: serverTimestamp(),
      });
    }

    for (const st of seed.staff) {
      batch.set(doc(db, `workspaces/${wsId}/staff`, st.id), {
        ownerId: params.uid,
        managerUid: st.managerUid || '',
        staffUid: st.staffUid || '',
        branchId: st.branchId,
        name: st.name.slice(0, 100),
        email: st.email.slice(0, 160),
        role: st.role.slice(0, 60),
        department: st.department,
        country: st.country.slice(0, 80),
        timezone: st.timezone.slice(0, 64),
        status: st.status,
        checkInTime: (st.checkInTime || '').slice(0, 32),
        monthlySalesUsd: st.monthlySalesUsd,
        tasksCompleted: st.tasksCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const t of seed.tasks) {
      batch.set(doc(db, `workspaces/${wsId}/tasks`, t.id), {
        ownerId: params.uid,
        managerUid: t.managerUid || '',
        assigneeUid: t.assigneeUid || '',
        staffId: t.staffId,
        staffName: t.staffName.slice(0, 100),
        branchId: t.branchId,
        title: t.title.slice(0, 180),
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate.slice(0, 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const c of seed.customers) {
      batch.set(doc(db, `workspaces/${wsId}/customers`, c.id), {
        ownerId: params.uid,
        managerUid: c.managerUid || '',
        branchId: c.branchId,
        name: c.name.slice(0, 100),
        email: (c.email || '').slice(0, 160),
        phone: (c.phone || '').slice(0, 40),
        totalSpentUsd: c.totalSpentUsd,
        amountOwingUsd: c.amountOwingUsd,
        lastVisitDaysAgo: c.lastVisitDaysAgo,
        purchaseCount: c.purchaseCount,
        lastOrderSummary: (c.lastOrderSummary || '').slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const inv of seed.inventory) {
      batch.set(doc(db, `workspaces/${wsId}/inventory`, inv.id), {
        ownerId: params.uid,
        managerUid: inv.managerUid || '',
        branchId: inv.branchId,
        name: inv.name.slice(0, 140),
        category: inv.category.slice(0, 60),
        quantity: inv.quantity,
        reorderLevel: inv.reorderLevel,
        unitPriceUsd: inv.unitPriceUsd,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ap of seed.approvals) {
      batch.set(doc(db, `workspaces/${wsId}/approvals`, ap.id), {
        ownerId: params.uid,
        managerUid: ap.managerUid || '',
        requesterUid: params.uid,
        requesterName: ap.requesterName.slice(0, 100),
        branchId: ap.branchId,
        branchName: ap.branchName.slice(0, 100),
        department: ap.department,
        description: ap.description.slice(0, 240),
        amountUsd: ap.amountUsd,
        requiresCeo: ap.requiresCeo,
        status: ap.status,
        managerNote: (ap.managerNote || '').slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const rc of seed.receipts) {
      batch.set(doc(db, `workspaces/${wsId}/receipts`, rc.id), {
        ownerId: params.uid,
        receiptNumber: rc.receiptNumber.slice(0, 64),
        receiptType: rc.receiptType,
        customerId: rc.customerId || '',
        customerName: rc.customerName.slice(0, 100),
        customerPhone: (rc.customerPhone || '').slice(0, 40),
        itemsSummary: rc.itemsSummary.slice(0, 400),
        totalUsd: rc.totalUsd,
        amountOwingUsd: rc.amountOwingUsd,
        paymentMethod: rc.paymentMethod.slice(0, 40),
        companyName: seed.workspace.name.slice(0, 120),
        dateIso: rc.dateIso.slice(0, 64),
        createdAt: serverTimestamp(),
      });
    }

    for (const mt of seed.meetings) {
      batch.set(doc(db, `workspaces/${wsId}/meetings`, mt.id), {
        ownerId: params.uid,
        title: mt.title.slice(0, 160),
        rawNotes: mt.rawNotes.slice(0, 6000),
        agendaJson: JSON.stringify(mt.agenda).slice(0, 4000),
        summary: mt.summary.slice(0, 4000),
        actionsJson: JSON.stringify(mt.nextActions).slice(0, 4000),
        createdAt: serverTimestamp(),
      });
    }

    currentPath = `workspaces/${wsId}/seed_batch`;
    await batch.commit();
    return wsId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, currentPath);
  }
}

export function subscribeWorkspaceData(
  workspaceId: string,
  ownerUid: string,
  onUpdate: (partial: Partial<WorkspaceDataset>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const handleErr = (op: OperationType, path: string) => (err: unknown) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  let disposed = false;
  let secondaryTimer: number | undefined;
  let subscribedOwnerUid: string | null = null;

  const startSubcollections = (targetOwnerUid: string) => {
    if (subscribedOwnerUid === targetOwnerUid || disposed) return;
    subscribedOwnerUid = targetOwnerUid;

    const subCol = (
      name:
        | 'branches'
        | 'sales'
        | 'staff'
        | 'tasks'
        | 'customers'
        | 'inventory'
        | 'approvals'
        | 'receipts'
        | 'meetings',
      mapper: (id: string, d: Record<string, any>) => any,
      maxDocs = 50
    ) => {
      const path = `workspaces/${workspaceId}/${name}`;
      const q = query(collection(db, path), where('ownerId', '==', targetOwnerUid), limit(maxDocs));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            onUpdate({ [name]: snap.docs.map((docSnap) => mapper(docSnap.id, docSnap.data())) });
          },
          handleErr(OperationType.LIST, path)
        )
      );
    };

    // Load Today's Sales and primary branch data first
    subCol('sales', (id, d) => ({
      id,
      ownerId: d.ownerId,
      managerUid: d.managerUid,
      branchId: d.branchId,
      productName: d.productName,
      amountUsd: Number(d.amountUsd || 0),
      customerName: d.customerName,
      paymentMethod: d.paymentMethod,
      recordedByUid: d.recordedByUid,
      createdAtIso: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
    } as Sale), 40);

    subCol('branches', (id, d) => ({
      id,
      ownerId: d.ownerId,
      managerUid: d.managerUid,
      managerEmail: d.managerEmail,
      managerName: d.managerName,
      name: d.name,
      city: d.city,
      country: d.country,
      timezone: d.timezone,
      todaySalesUsd: Number(d.todaySalesUsd || 0),
      monthlySalesUsd: Number(d.monthlySalesUsd || 0),
      previousMonthSalesUsd: Number(d.previousMonthSalesUsd || 0),
      staffWorkingCount: Number(d.staffWorkingCount || 0),
      owingTotalUsd: Number(d.owingTotalUsd || 0),
    } as Branch), 25);

    secondaryTimer = window.setTimeout(() => {
      if (disposed) return;

      subCol('staff', (id, d) => ({
        id,
        ownerId: d.ownerId,
        managerUid: d.managerUid,
        staffUid: d.staffUid,
        branchId: d.branchId,
        name: d.name,
        email: d.email,
        role: d.role,
        department: d.department,
        country: d.country,
        timezone: d.timezone,
        status: d.status,
        checkInTime: d.checkInTime || '',
        monthlySalesUsd: Number(d.monthlySalesUsd || 0),
        tasksCompleted: Number(d.tasksCompleted || 0),
      } as StaffMember));

      subCol('tasks', (id, d) => ({
        id,
        ownerId: d.ownerId,
        managerUid: d.managerUid,
        assigneeUid: d.assigneeUid,
        staffId: d.staffId,
        staffName: d.staffName,
        branchId: d.branchId,
        title: d.title,
        priority: d.priority,
        status: d.status,
        dueDate: d.dueDate,
      } as StaffTask));

      subCol('customers', (id, d) => ({
        id,
        ownerId: d.ownerId,
        managerUid: d.managerUid,
        branchId: d.branchId,
        name: d.name,
        email: d.email || '',
        phone: d.phone || '',
        totalSpentUsd: Number(d.totalSpentUsd || 0),
        amountOwingUsd: Number(d.amountOwingUsd || 0),
        lastVisitDaysAgo: Number(d.lastVisitDaysAgo || 0),
        purchaseCount: Number(d.purchaseCount || 0),
        lastOrderSummary: d.lastOrderSummary || '',
      } as Customer));

      subCol('inventory', (id, d) => ({
        id,
        ownerId: d.ownerId,
        managerUid: d.managerUid,
        branchId: d.branchId,
        name: d.name,
        category: d.category,
        quantity: Number(d.quantity || 0),
        reorderLevel: Number(d.reorderLevel || 0),
        unitPriceUsd: Number(d.unitPriceUsd || 0),
      } as InventoryItem));

      subCol('approvals', (id, d) => ({
        id,
        ownerId: d.ownerId,
        managerUid: d.managerUid,
        requesterUid: d.requesterUid,
        requesterName: d.requesterName,
        branchId: d.branchId,
        branchName: d.branchName,
        department: d.department,
        description: d.description,
        amountUsd: Number(d.amountUsd || 0),
        requiresCeo: Boolean(d.requiresCeo),
        status: d.status,
        managerNote: d.managerNote || '',
        createdAtIso: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      } as SpendApproval));

      subCol('receipts', (id, d) => ({
        id,
        ownerId: d.ownerId,
        receiptNumber: d.receiptNumber,
        receiptType: d.receiptType,
        customerId: d.customerId || '',
        customerName: d.customerName,
        customerPhone: d.customerPhone || '',
        itemsSummary: d.itemsSummary,
        totalUsd: Number(d.totalUsd || 0),
        amountOwingUsd: Number(d.amountOwingUsd || 0),
        paymentMethod: d.paymentMethod,
        companyName: d.companyName,
        dateIso: d.dateIso,
      } as ReceiptRecord));

      subCol('meetings', (id, d) => {
        let agenda: string[] = [];
        let nextActions: MeetingRecord['nextActions'] = [];
        try {
          agenda = JSON.parse(d.agendaJson || '[]');
        } catch {
          agenda = [];
        }
        try {
          nextActions = JSON.parse(d.actionsJson || '[]');
        } catch {
          nextActions = [];
        }
        return {
          id,
          ownerId: d.ownerId,
          title: d.title,
          rawNotes: d.rawNotes,
          agenda,
          summary: d.summary,
          nextActions,
          createdAtIso: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
        } as MeetingRecord;
      });
    }, 200);
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', workspaceId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          onUpdate({
            workspace: {
              id: snap.id,
              ownerId: d.ownerId,
              name: d.name,
              businessType: d.businessType,
              mode: d.mode,
              baseCurrency: d.baseCurrency,
              plan: d.plan,
              country: d.country,
            } as Workspace,
          });
          startSubcollections(d.ownerId || ownerUid);
        }
      },
      handleErr(OperationType.GET, `workspaces/${workspaceId}`)
    )
  );

  return () => {
    disposed = true;
    if (secondaryTimer !== undefined) {
      window.clearTimeout(secondaryTimer);
    }
    unsubs.forEach((fn) => fn());
  };
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  patch: Partial<{
    name: string;
    businessType: string;
    mode: WorkspaceMode;
    baseCurrency: CurrencyCode;
    plan: PlanTier;
    country: string;
  }>
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSaleDoc(workspaceId: string, sale: Omit<Sale, 'id' | 'createdAtIso'>): Promise<string> {
  const path = `workspaces/${workspaceId}/sales`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: sale.ownerId,
      managerUid: sale.managerUid || '',
      branchId: sale.branchId,
      productName: sale.productName.slice(0, 140),
      amountUsd: Math.max(0, Number(sale.amountUsd)),
      customerName: sale.customerName.slice(0, 100),
      paymentMethod: sale.paymentMethod,
      recordedByUid: sale.recordedByUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createBranchDoc(workspaceId: string, branch: Omit<Branch, 'id'>): Promise<string> {
  const path = `workspaces/${workspaceId}/branches`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: branch.ownerId,
      managerUid: branch.managerUid || '',
      managerEmail: (branch.managerEmail || '').slice(0, 160),
      managerName: branch.managerName.slice(0, 100),
      name: branch.name.slice(0, 100),
      city: branch.city.slice(0, 80),
      country: branch.country.slice(0, 80),
      timezone: branch.timezone.slice(0, 64),
      todaySalesUsd: Math.max(0, Number(branch.todaySalesUsd)),
      monthlySalesUsd: Math.max(0, Number(branch.monthlySalesUsd)),
      previousMonthSalesUsd: Math.max(0, Number(branch.previousMonthSalesUsd)),
      staffWorkingCount: Math.max(0, Math.round(branch.staffWorkingCount)),
      owingTotalUsd: Math.max(0, Number(branch.owingTotalUsd)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBranchDoc(
  workspaceId: string,
  branchId: string,
  patch: Partial<Branch>
): Promise<void> {
  const path = `workspaces/${workspaceId}/branches/${branchId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStaffDoc(workspaceId: string, member: Omit<StaffMember, 'id'>): Promise<string> {
  const path = `workspaces/${workspaceId}/staff`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: member.ownerId,
      managerUid: member.managerUid || '',
      staffUid: member.staffUid || '',
      branchId: member.branchId,
      name: member.name.slice(0, 100),
      email: member.email.slice(0, 160),
      role: member.role.slice(0, 60),
      department: member.department,
      country: member.country.slice(0, 80),
      timezone: member.timezone.slice(0, 64),
      status: member.status,
      checkInTime: (member.checkInTime || '').slice(0, 32),
      monthlySalesUsd: Math.max(0, Number(member.monthlySalesUsd)),
      tasksCompleted: Math.max(0, Math.round(member.tasksCompleted)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStaffDoc(
  workspaceId: string,
  staffId: string,
  patch: Partial<StaffMember>
): Promise<void> {
  const path = `workspaces/${workspaceId}/staff/${staffId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTaskDoc(workspaceId: string, task: Omit<StaffTask, 'id'>): Promise<string> {
  const path = `workspaces/${workspaceId}/tasks`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: task.ownerId,
      managerUid: task.managerUid || '',
      assigneeUid: task.assigneeUid || '',
      staffId: task.staffId,
      staffName: task.staffName.slice(0, 100),
      branchId: task.branchId,
      title: task.title.slice(0, 180),
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate.slice(0, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskStatusDoc(
  workspaceId: string,
  taskId: string,
  status: 'pending' | 'done'
): Promise<void> {
  const path = `workspaces/${workspaceId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, path), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCustomerDoc(workspaceId: string, customer: Omit<Customer, 'id'>): Promise<string> {
  const path = `workspaces/${workspaceId}/customers`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: customer.ownerId,
      managerUid: customer.managerUid || '',
      branchId: customer.branchId,
      name: customer.name.slice(0, 100),
      email: (customer.email || '').slice(0, 160),
      phone: (customer.phone || '').slice(0, 40),
      totalSpentUsd: Math.max(0, Number(customer.totalSpentUsd)),
      amountOwingUsd: Math.max(0, Number(customer.amountOwingUsd)),
      lastVisitDaysAgo: Math.max(0, Math.round(customer.lastVisitDaysAgo)),
      purchaseCount: Math.max(0, Math.round(customer.purchaseCount)),
      lastOrderSummary: (customer.lastOrderSummary || '').slice(0, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomerDoc(
  workspaceId: string,
  customerId: string,
  patch: Partial<Customer>
): Promise<void> {
  const path = `workspaces/${workspaceId}/customers/${customerId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createInventoryDoc(workspaceId: string, item: Omit<InventoryItem, 'id'>): Promise<string> {
  const path = `workspaces/${workspaceId}/inventory`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: item.ownerId,
      managerUid: item.managerUid || '',
      branchId: item.branchId,
      name: item.name.slice(0, 140),
      category: item.category.slice(0, 60),
      quantity: Math.max(0, Math.round(item.quantity)),
      reorderLevel: Math.max(0, Math.round(item.reorderLevel)),
      unitPriceUsd: Math.max(0, Number(item.unitPriceUsd)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInventoryDoc(
  workspaceId: string,
  itemId: string,
  patch: Partial<InventoryItem>
): Promise<void> {
  const path = `workspaces/${workspaceId}/inventory/${itemId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInventoryDoc(workspaceId: string, itemId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/inventory/${itemId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createApprovalDoc(
  workspaceId: string,
  approval: Omit<SpendApproval, 'id' | 'createdAtIso'>
): Promise<string> {
  const path = `workspaces/${workspaceId}/approvals`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: approval.ownerId,
      managerUid: approval.managerUid || '',
      requesterUid: approval.requesterUid,
      requesterName: approval.requesterName.slice(0, 100),
      branchId: approval.branchId,
      branchName: approval.branchName.slice(0, 100),
      department: approval.department,
      description: approval.description.slice(0, 240),
      amountUsd: Math.max(0, Number(approval.amountUsd)),
      requiresCeo: approval.amountUsd > 100000,
      status: approval.status,
      managerNote: (approval.managerNote || '').slice(0, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateApprovalDoc(
  workspaceId: string,
  approvalId: string,
  patch: { status: SpendApproval['status']; managerNote?: string }
): Promise<void> {
  const path = `workspaces/${workspaceId}/approvals/${approvalId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createReceiptDoc(
  workspaceId: string,
  receipt: Omit<ReceiptRecord, 'id'>
): Promise<string> {
  const path = `workspaces/${workspaceId}/receipts`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: receipt.ownerId,
      receiptNumber: receipt.receiptNumber.slice(0, 64),
      receiptType: receipt.receiptType,
      customerId: (receipt.customerId || '').slice(0, 128),
      customerName: receipt.customerName.slice(0, 100),
      customerPhone: (receipt.customerPhone || '').slice(0, 40),
      itemsSummary: receipt.itemsSummary.slice(0, 400),
      totalUsd: Math.max(0, Number(receipt.totalUsd)),
      amountOwingUsd: Math.max(0, Number(receipt.amountOwingUsd)),
      paymentMethod: String(receipt.paymentMethod).slice(0, 40),
      companyName: receipt.companyName.slice(0, 120),
      dateIso: receipt.dateIso.slice(0, 64),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createMeetingDoc(
  workspaceId: string,
  meeting: Omit<MeetingRecord, 'id' | 'createdAtIso'>
): Promise<string> {
  const path = `workspaces/${workspaceId}/meetings`;
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: meeting.ownerId,
      title: (meeting.title || 'Meeting Notes').slice(0, 160),
      rawNotes: (meeting.rawNotes || 'Meeting notes').slice(0, 6000),
      agendaJson: JSON.stringify(meeting.agenda || []).slice(0, 4000),
      summary: (meeting.summary || 'Summary recorded').slice(0, 4000),
      actionsJson: JSON.stringify(meeting.nextActions || []).slice(0, 4000),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface FounderOverviewData {
  users: UserProfileRecord[];
  workspaces: Workspace[];
  transactions: (Sale & { workspaceId: string; companyName: string })[];
}

export async function fetchFounderPlatformOverview(): Promise<FounderOverviewData> {
  try {
    const [usersSnap, workspacesSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'workspaces'), limit(50))),
    ]);

    const users: UserProfileRecord[] = usersSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid || d.id,
        email: data.email || '',
        displayName: data.displayName || '',
        activeWorkspaceId: data.activeWorkspaceId || '',
      };
    });

    const workspaces: Workspace[] = workspacesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        name: data.name,
        businessType: data.businessType || 'General Business',
        mode: data.mode,
        baseCurrency: data.baseCurrency,
        plan: data.plan,
        country: data.country,
      };
    });

    const txLists = await Promise.all(
      workspaces.slice(0, 20).map(async (ws) => {
        const salesSnap = await getDocs(query(collection(db, `workspaces/${ws.id}/sales`), limit(30)));
        return salesSnap.docs.map((s) => {
          const d = s.data();
          return {
            id: s.id,
            workspaceId: ws.id,
            companyName: ws.name,
            ownerId: d.ownerId,
            managerUid: d.managerUid,
            branchId: d.branchId,
            productName: d.productName,
            amountUsd: Number(d.amountUsd || 0),
            customerName: d.customerName,
            paymentMethod: d.paymentMethod,
            recordedByUid: d.recordedByUid,
            createdAtIso: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
          };
        });
      })
    );

    return {
      users,
      workspaces,
      transactions: txLists.flat(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'founder_overview');
  }
}

export async function deleteWorkspaceAsFounder(workspaceId: string): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteSaleAsFounder(workspaceId: string, saleId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/sales/${saleId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
