import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, where, query,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { Category } from '@/types'

type CategoryInput = { name: string; projectId: string }

export class CategoryService extends BaseService {
  static subscribe(orgId: string, cb: (items: Category[]) => void) {
    return onSnapshot(this.orgQuery('categories', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Category)))
    })
  }

  static subscribeByProject(orgId: string, projectId: string, cb: (items: Category[]) => void) {
    const q = query(
      collection(this.db, 'categories'),
      where('organizationId', '==', orgId),
      where('projectId', '==', projectId),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Category)))
    })
  }

  static async create(orgId: string, data: CategoryInput): Promise<string> {
    const ref = doc(collection(this.db, 'categories'))
    await setDoc(ref, { ...data, organizationId: orgId, createdAt: serverTimestamp() })
    return ref.id
  }

  static async update(id: string, name: string): Promise<void> {
    await updateDoc(doc(this.db, 'categories', id), { name })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'categories', id))
  }
}
