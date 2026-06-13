import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { Task } from '@/types'

type TaskInput = Omit<Task, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'updatedAt'>

export class TaskService extends BaseService {
  static subscribe(orgId: string, cb: (items: Task[]) => void) {
    return onSnapshot(this.orgQuery('tasks', orgId), snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)))
    })
  }

  static async create(orgId: string, userId: string, data: TaskInput): Promise<string> {
    const ref = doc(collection(this.db, 'tasks'))
    await setDoc(ref, {
      ...data,
      organizationId: orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<TaskInput>): Promise<void> {
    await updateDoc(doc(this.db, 'tasks', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'tasks', id))
  }
}
