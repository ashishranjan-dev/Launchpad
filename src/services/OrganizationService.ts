import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { Organization } from '@/types'

type OrgInput = Omit<Organization, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>

export class OrganizationService extends BaseService {
  static subscribeUserOrgs(userId: string, cb: (orgIds: string[]) => void) {
    const q = query(collection(this.db, 'organizationMembers'), where('userId', '==', userId))
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => d.data().organizationId as string))
    })
  }

  static async create(ownerId: string, data: OrgInput): Promise<string> {
    const ref = doc(collection(this.db, 'organizations'))
    await setDoc(ref, {
      ...data,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    const memberRef = doc(this.db, 'organizationMembers', `${ref.id}_${ownerId}`)
    await setDoc(memberRef, {
      organizationId: ref.id,
      userId: ownerId,
      role: 'owner',
      joinedAt: serverTimestamp(),
    })
    return ref.id
  }

  static async update(id: string, data: Partial<OrgInput>): Promise<void> {
    await updateDoc(doc(this.db, 'organizations', id), { ...data, updatedAt: serverTimestamp() })
  }

  static async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'organizations', id))
  }
}
