import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { TestTemplate, TemplateItem } from '@/types'

type TemplateInput = {
  name: string
  description: string
  projectId: string
  items: TemplateItem[]
}

export class TemplateService extends BaseService {
  static subscribe(orgId: string, cb: (items: TestTemplate[]) => void) {
    return onSnapshot(this.orgQuery('testTemplates', orgId), snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() } as TestTemplate))
      items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
      cb(items)
    })
  }

  static async create(orgId: string, userId: string, data: TemplateInput): Promise<string> {
    const ref = doc(collection(this.db, 'testTemplates'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<TemplateInput>): Promise<void> {
    await updateDoc(doc(this.db, 'testTemplates', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'testTemplates', id))
  }
}
