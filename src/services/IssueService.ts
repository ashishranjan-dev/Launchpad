import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { Issue } from '@/types'

type IssueInput = Omit<Issue, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'updatedAt'>

export class IssueService extends BaseService {
  static subscribe(orgId: string, cb: (items: Issue[]) => void) {
    return onSnapshot(this.orgQuery('issues', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Issue)))
    })
  }

  static subscribeByProject(orgId: string, projectId: string, cb: (items: Issue[]) => void) {
    const q = query(
      collection(this.db, 'issues'),
      where('organizationId', '==', orgId),
      where('projectId', '==', projectId),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Issue)))
    })
  }

  static async create(orgId: string, userId: string, data: IssueInput): Promise<string> {
    const ref = doc(collection(this.db, 'issues'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<IssueInput>): Promise<void> {
    await updateDoc(doc(this.db, 'issues', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'issues', id))
  }
}
