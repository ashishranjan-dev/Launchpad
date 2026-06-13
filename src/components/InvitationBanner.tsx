import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { MemberService } from '@/services'
import { Mail, Check, X, Building2, Shield, Pencil, Eye, Crown } from 'lucide-react'
import toast from 'react-hot-toast'
import type { OrganizationInvite, MemberRole } from '@/types'

const ROLE_META: Record<MemberRole, { icon: React.ElementType; label: string; color: string }> = {
  owner:  { icon: Crown,  label: 'Owner',  color: 'text-amber-500' },
  admin:  { icon: Shield, label: 'Admin',  color: 'text-blue-500' },
  editor: { icon: Pencil, label: 'Editor', color: 'text-purple-500' },
  viewer: { icon: Eye,    label: 'Viewer', color: 'text-slate-500' },
}

export function InvitationBanner() {
  const { currentUser } = useAuth()
  const [invites, setInvites] = useState<OrganizationInvite[]>([])
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    if (!currentUser?.email) return
    return MemberService.subscribeUserInvites(currentUser.email, setInvites)
  }, [currentUser])

  const handleAccept = async (invite: OrganizationInvite) => {
    if (!currentUser) return
    setProcessing(invite.id)
    try {
      await MemberService.acceptInvite(invite, currentUser.uid)
      toast.success(`Joined ${invite.organizationName ?? 'the organization'}!`)
    } catch {
      toast.error('Failed to accept invitation')
    } finally {
      setProcessing(null)
    }
  }

  const handleDecline = async (invite: OrganizationInvite) => {
    setProcessing(invite.id)
    try {
      await MemberService.declineInvite(invite.id)
      toast('Invitation declined')
    } catch {
      toast.error('Failed to decline invitation')
    } finally {
      setProcessing(null)
    }
  }

  if (invites.length === 0) return null

  return (
    <div className="space-y-2 mx-6 mt-4">
      {invites.map(invite => {
        const roleMeta = ROLE_META[invite.role] ?? ROLE_META.viewer
        const RoleIcon = roleMeta.icon
        const isProcessing = processing === invite.id

        return (
          <div
            key={invite.id}
            className="flex items-center gap-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3"
          >
            {/* Icon */}
            <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center flex-shrink-0">
              <Mail size={17} className="text-blue-500" />
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                You've been invited to join{' '}
                <span className="text-blue-600 dark:text-blue-400">
                  {invite.organizationName ?? 'an organization'}
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                <Building2 size={11} />
                {invite.organizationName}
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <RoleIcon size={11} className={roleMeta.color} />
                <span className={roleMeta.color + ' font-medium'}>{roleMeta.label}</span>
                {invite.invitedBy && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    invited by {(invite as any).invitedByName ?? invite.invitedBy}
                  </>
                )}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => handleDecline(invite)}
                disabled={isProcessing}
                className="btn btn-ghost py-1.5 px-3 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 text-xs"
              >
                <X size={13} /> Decline
              </button>
              <button
                onClick={() => handleAccept(invite)}
                disabled={isProcessing}
                className="btn btn-primary py-1.5 px-3 text-xs"
              >
                {isProcessing ? (
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><Check size={13} /> Accept</>
                )}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
