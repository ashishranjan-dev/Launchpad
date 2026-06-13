import {
  collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, where, getDoc,
} from 'firebase/firestore'
import { BaseService } from './base'
import type { OrganizationMember, OrganizationInvite, MemberRole } from '@/types'

export class MemberService extends BaseService {
  static subscribeMembers(orgId: string, cb: (items: OrganizationMember[]) => void) {
    const q = query(collection(this.db, 'organizationMembers'), where('organizationId', '==', orgId))
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as OrganizationMember)))
    })
  }

  static subscribePendingInvites(orgId: string, cb: (items: OrganizationInvite[]) => void) {
    const q = query(
      collection(this.db, 'organizationInvites'),
      where('organizationId', '==', orgId),
      where('status', '==', 'pending'),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as OrganizationInvite)))
    })
  }

  static subscribeUserInvites(email: string, cb: (items: OrganizationInvite[]) => void) {
    const q = query(
      collection(this.db, 'organizationInvites'),
      where('email', '==', email.toLowerCase()),
      where('status', '==', 'pending'),
    )
    return onSnapshot(q, snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as OrganizationInvite)))
    })
  }

  static async fetchUserProfile(userId: string) {
    const snap = await getDoc(doc(this.db, 'users', userId))
    return snap.exists() ? snap.data() : null
  }

  static async invite(
    orgId: string,
    orgName: string,
    email: string,
    role: MemberRole,
    invitedBy: string,
    invitedByName: string | null,
  ): Promise<string> {
    const ref = doc(collection(this.db, 'organizationInvites'))
    await setDoc(ref, {
      organizationId: orgId,
      organizationName: orgName,
      email: email.toLowerCase(),
      role,
      status: 'pending',
      invitedBy,
      invitedByName,
      createdAt: serverTimestamp(),
    })
    return ref.id
  }

  static async updateRole(memberId: string, role: MemberRole): Promise<void> {
    await updateDoc(doc(this.db, 'organizationMembers', memberId), { role })
  }

  static async removeMember(memberId: string): Promise<void> {
    await deleteDoc(doc(this.db, 'organizationMembers', memberId))
  }

  static async acceptInvite(invite: OrganizationInvite, userId: string): Promise<void> {
    const memberId = `${invite.organizationId}_${userId}`
    await setDoc(doc(this.db, 'organizationMembers', memberId), {
      organizationId: invite.organizationId,
      userId,
      role: invite.role,
      joinedAt: serverTimestamp(),
    })
    await updateDoc(doc(this.db, 'organizationInvites', invite.id), { status: 'accepted' })
  }

  static async declineInvite(inviteId: string): Promise<void> {
    await updateDoc(doc(this.db, 'organizationInvites', inviteId), { status: 'declined' })
  }

  static async cancelInvite(inviteId: string): Promise<void> {
    await updateDoc(doc(this.db, 'organizationInvites', inviteId), { status: 'declined' })
  }
}
