import {
  collection, doc, getDoc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { Project } from '@/types'

type ProjectInput = Omit<Project, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'updatedAt'>

export class ProjectService extends BaseService {
  static subscribe(orgId: string, cb: (items: Project[]) => void) {
    return onSnapshot(this.orgQuery('projects', orgId), snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() } as Project))
      items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
      cb(items)
    })
  }

  static async getById(id: string): Promise<Project | null> {
    const snap = await getDoc(doc(this.db, 'projects', id))
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as Project) : null
  }

  static subscribeByProject(orgId: string, projectId: string, cb: (items: Project[]) => void) {
    const q = query(
      collection(this.db, 'projects'),
      where('organizationId', '==', orgId),
      where('id', '==', projectId),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Project)))
    })
  }

  static async create(orgId: string, userId: string, data: ProjectInput): Promise<string> {
    const ref = doc(collection(this.db, 'projects'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<ProjectInput>): Promise<void> {
    await updateDoc(doc(this.db, 'projects', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'projects', id))
  }
}
