import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { TestCase } from '@/types'

type TestCaseInput = Omit<TestCase, 'id' | 'organizationId' | 'createdBy' | 'createdAt'>

export class TestCaseService extends BaseService {
  static subscribe(orgId: string, cb: (items: TestCase[]) => void) {
    return onSnapshot(this.orgQuery('testCases', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestCase)))
    })
  }

  static subscribeByProject(orgId: string, projectId: string, cb: (items: TestCase[]) => void) {
    const q = query(
      collection(this.db, 'testCases'),
      where('organizationId', '==', orgId),
      where('projectId', '==', projectId),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestCase)))
    })
  }

  static async create(orgId: string, userId: string, data: TestCaseInput): Promise<string> {
    const ref = doc(collection(this.db, 'testCases'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<TestCaseInput>): Promise<void> {
    await updateDoc(doc(this.db, 'testCases', id), data)
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'testCases', id))
  }
}
