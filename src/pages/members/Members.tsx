import { useState, useEffect } from 'react'
import { MemberService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Avatar } from '@/components/ui/Avatar'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatDate } from '@/utils/helpers'
import { MEMBER_ROLES } from '@/utils/constants'
import {
  Users, UserPlus, Trash2, Crown, Shield, Eye,
  Pencil, Clock, X, MailCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { OrganizationMember, OrganizationInvite, MemberRole } from '@/types'

const ROLE_META: Record<MemberRole, { icon: React.ElementType; color: string; label: string; desc: string }> = {
  owner:  { icon: Crown,  color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',     label: 'Owner',  desc: 'Full access + org management' },
  admin:  { icon: Shield, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',         label: 'Admin',  desc: 'View, edit, and delete anything' },
  editor: { icon: Pencil, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300', label: 'Editor', desc: 'View and edit, cannot delete' },
  viewer: { icon: Eye,    color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',        label: 'Viewer', desc: 'Read-only access' },
}

interface MemberWithProfile extends OrganizationMember {
  name: string
  email: string
  photoURL: string | null
}

export default function Members() {
  const { currentOrg, isOwner, canAdmin } = useOrganization()
  const { currentUser } = useAuth()

  const [tab, setTab] = useState<'members' | 'invites'>('members')
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [invites, setInvites] = useState<OrganizationInvite[]>([])
  const [loadingMembers, setLoadingMembers] = useState(true)
  const [loadingInvites, setLoadingInvites] = useState(true)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<MemberRole>('editor')
  const [inviting, setInviting] = useState(false)

  const [removeTarget, setRemoveTarget] = useState<MemberWithProfile | null>(null)
  const [removing, setRemoving] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<OrganizationInvite | null>(null)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (!currentOrg) return
    return MemberService.subscribeMembers(currentOrg.id, async raw => {
      const enriched: MemberWithProfile[] = await Promise.all(
        raw.map(async m => {
          const u = await MemberService.fetchUserProfile(m.userId) ?? {}
          return { ...m, name: (u as any).name ?? m.userId, email: (u as any).email ?? '', photoURL: (u as any).photoURL ?? null }
        })
      )
      enriched.sort((a, b) => {
        if (a.role === 'owner') return -1
        if (b.role === 'owner') return 1
        return a.name.localeCompare(b.name)
      })
      setMembers(enriched)
      setLoadingMembers(false)
    })
  }, [currentOrg])

  useEffect(() => {
    if (!currentOrg) return
    return MemberService.subscribePendingInvites(currentOrg.id, items => {
      setInvites(items)
      setLoadingInvites(false)
    })
  }, [currentOrg])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentOrg || !currentUser) return
    const email = inviteEmail.trim().toLowerCase()
    if (invites.some(i => i.email.toLowerCase() === email)) {
      toast.error('A pending invite already exists for this email'); return
    }
    if (members.some(m => m.email.toLowerCase() === email)) {
      toast.error('This person is already a member'); return
    }
    setInviting(true)
    try {
      await MemberService.invite(
        currentOrg.id,
        currentOrg.name,
        email,
        inviteRole,
        currentUser.uid,
        currentUser.displayName || currentUser.email,
      )
      toast.success(`Invitation sent to ${email}`)
      setInviteOpen(false)
      setInviteEmail('')
      setInviteRole('editor')
      setTab('invites')
    } catch { toast.error('Failed to send invite') }
    finally { setInviting(false) }
  }

  const handleRoleChange = async (member: MemberWithProfile, newRole: MemberRole) => {
    if (!canAdmin) return
    try {
      await MemberService.updateRole(member.id, newRole)
      toast.success('Role updated')
    } catch { toast.error('Failed to update role') }
  }

  const handleRemove = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await MemberService.removeMember(removeTarget.id)
      toast.success('Member removed')
      setRemoveTarget(null)
    } catch { toast.error('Failed to remove') }
    finally { setRemoving(false) }
  }

  const handleCancelInvite = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await MemberService.cancelInvite(cancelTarget.id)
      toast.success('Invitation cancelled')
      setCancelTarget(null)
    } catch { toast.error('Failed to cancel') }
    finally { setCancelling(false) }
  }

  if (loadingMembers) return <PageSpinner />

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setTab('members')}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
              tab === 'members'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            Members <span className="ml-1 text-xs opacity-60">{members.length}</span>
          </button>
          <button
            onClick={() => setTab('invites')}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
              tab === 'invites'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            Pending Invites
            {invites.length > 0 && (
              <span className="ml-1.5 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{invites.length}</span>
            )}
          </button>
        </div>
        {canAdmin && (
          <button onClick={() => setInviteOpen(true)} className="btn btn-primary">
            <UserPlus size={16} /> Invite Member
          </button>
        )}
      </div>

      {/* Role legend */}
      <div className="flex flex-wrap gap-3">
        {(Object.entries(ROLE_META) as [MemberRole, typeof ROLE_META[MemberRole]][]).map(([role, meta]) => {
          const Icon = meta.icon
          return (
            <div key={role} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className={`badge ${meta.color} gap-1 py-0.5 px-2`}>
                <Icon size={10} />{meta.label}
              </span>
              <span>{meta.desc}</span>
            </div>
          )
        })}
      </div>

      {/* Members tab */}
      {tab === 'members' && (
        members.length === 0 ? (
          <div className="card"><EmptyState icon={Users} title="No members" description="Invite team members to collaborate" /></div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="table-th">Member</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Joined</th>
                  {canAdmin && <th className="table-th text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {members.map(m => {
                  const meta = ROLE_META[m.role] ?? ROLE_META.viewer
                  const RoleIcon = meta.icon
                  const isSelf = m.userId === currentUser?.uid
                  const isOrgOwner = m.role === 'owner'
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.name} photoURL={m.photoURL} size="sm" />
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100 text-sm">
                              {m.name}
                              {isSelf && <span className="ml-1.5 text-xs text-slate-400">(you)</span>}
                            </p>
                            <p className="text-xs text-slate-400">{m.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td">
                        {canAdmin && !isOrgOwner && !isSelf ? (
                          <select
                            value={m.role}
                            onChange={e => handleRoleChange(m, e.target.value as MemberRole)}
                            className="input py-1 px-2 text-xs w-auto"
                          >
                            {MEMBER_ROLES.filter(r => r.value !== 'owner').map(r => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span className={`badge ${meta.color} gap-1.5`}>
                            <RoleIcon size={11} /> {meta.label}
                          </span>
                        )}
                      </td>
                      <td className="table-td text-slate-500 dark:text-slate-400 text-sm">
                        {formatDate(m.joinedAt)}
                      </td>
                      {canAdmin && (
                        <td className="table-td text-right">
                          {!isOrgOwner && !isSelf && (
                            <button
                              onClick={() => setRemoveTarget(m)}
                              className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Pending invites tab */}
      {tab === 'invites' && (
        loadingInvites ? <PageSpinner /> :
        invites.length === 0 ? (
          <div className="card">
            <EmptyState icon={MailCheck} title="No pending invites" description="All invitations have been accepted or there are none yet" />
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="table-th">Email</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Invited</th>
                  <th className="table-th">Status</th>
                  {canAdmin && <th className="table-th text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invites.map(inv => {
                  const meta = ROLE_META[inv.role] ?? ROLE_META.viewer
                  const InvRoleIcon = meta.icon
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="table-td font-medium text-slate-900 dark:text-slate-100 text-sm">{inv.email}</td>
                      <td className="table-td">
                        <span className={`badge ${meta.color} gap-1.5`}>
                          <InvRoleIcon size={11} /> {meta.label}
                        </span>
                      </td>
                      <td className="table-td text-slate-500 dark:text-slate-400 text-sm">
                        {formatDate(inv.createdAt)}
                      </td>
                      <td className="table-td">
                        <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 gap-1.5">
                          <Clock size={11} /> Pending
                        </span>
                      </td>
                      {canAdmin && (
                        <td className="table-td text-right">
                          <button
                            onClick={() => setCancelTarget(inv)}
                            className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-xs"
                          >
                            <X size={14} /> Cancel
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Member" description="They will see an in-app notification to accept">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="label">Email Address *</label>
            <input
              className="input" type="email"
              value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com" required
            />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={inviteRole} onChange={e => setInviteRole(e.target.value as MemberRole)}>
              {MEMBER_ROLES.filter(r => r.value !== 'owner').map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">
              {ROLE_META[inviteRole]?.desc}
            </p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-700 dark:text-blue-300">
            When this person signs in with <strong>{inviteEmail || 'that email'}</strong>, they will see a banner to join <strong>{currentOrg?.name}</strong>.
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setInviteOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={inviting} className="btn btn-primary">
              {inviting ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!removeTarget} onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove} loading={removing}
        title="Remove Member"
        message={`Remove ${removeTarget?.name} from ${currentOrg?.name}? They will lose access immediately.`}
        confirmLabel="Remove"
      />

      <ConfirmDialog
        open={!!cancelTarget} onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelInvite} loading={cancelling}
        title="Cancel Invitation"
        message={`Cancel the invitation for ${cancelTarget?.email}?`}
        confirmLabel="Cancel Invite"
      />
    </div>
  )
}
