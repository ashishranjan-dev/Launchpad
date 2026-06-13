import {
  collection, doc, getDoc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { TestRun, TestExecution, RunStatus, ExecutionStatus } from '@/types'

export class ExecutionService extends BaseService {
  static subscribeRuns(orgId: string, cb: (items: TestRun[]) => void) {
    return onSnapshot(this.orgQuery('testRuns', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestRun)))
    })
  }

  /** All executions for an org — used by Dashboard / Reports */
  static subscribeExecutions(orgId: string, cb: (items: TestExecution[]) => void) {
    return onSnapshot(this.orgQuery('testExecutions', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestExecution)))
    })
  }

  /** Executions for a single run — used by ExecutionRun page */
  static subscribeExecutionsByRun(runId: string, cb: (items: TestExecution[]) => void) {
    const q = query(collection(this.db, 'testExecutions'), where('runId', '==', runId))
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestExecution)))
    })
  }

  static async getRun(runId: string): Promise<TestRun | null> {
    const snap = await getDoc(doc(this.db, 'testRuns', runId))
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as TestRun) : null
  }

  static async createRun(
    orgId: string,
    userId: string,
    data: Omit<TestRun, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'completedAt'>,
  ): Promise<string> {
    const ref = doc(collection(this.db, 'testRuns'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      completedAt: null,
    })
    return ref.id
  }

  static async createExecution(data: Omit<TestExecution, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const ref = doc(collection(this.db, 'testExecutions'))
    await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    return ref.id
  }

  static async updateExecution(id: string, data: {
    status?: ExecutionStatus
    remarks?: string
    executedBy?: string | null
  }): Promise<void> {
    await updateDoc(doc(this.db, 'testExecutions', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async updateRun(id: string, data: {
    status?: RunStatus
    completedAt?: any
    passedCount?: number
    failedCount?: number
    blockedCount?: number
    notTestedCount?: number
  }): Promise<void> {
    await updateDoc(doc(this.db, 'testRuns', id), data)
  }

  static async deleteRun(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'testRuns', id))
  }
}
