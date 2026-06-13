import { useState } from 'react'
import { OrganizationService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/utils/helpers'
import {
  Plus, Pencil, Trash2, Check, Crown, Globe, MapPin,
  Users, Briefcase, Building2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { CreateOrganizationForm } from '@/components/shared/CreateOrganizationForm'
import { Select } from '@/components/ui/Select'
import type { Organization } from '@/types'

const INDUSTRIES = [
  'Software & Technology', 'E-Commerce', 'Healthcare', 'Finance & Banking',
  'Education', 'Manufacturing', 'Retail', 'Media & Entertainment',
  'Consulting', 'Government', 'Non-Profit', 'Other',
]
const SIZES = ['1 (Just me)', '2–10', '11–50', '51–200', '201–500', '500+']
const ORG_TYPES = [
  { value: 'company', label: 'Company' },
  { value: 'team', label: 'Team' },
  { value: 'personal', label: 'Personal' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'other', label: 'Other' },
]

const TYPE_COLORS: Record<string, string> = {
  company:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  team:      'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  personal:  'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  freelance: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  other:     'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export default function Organizations() {
  const { organizations, currentOrg, switchOrganization } = useOrganization()
  const { currentUser } = useAuth()
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Organization | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Organization | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '', description: '', industry: '', size: '', location: '', website: '', type: 'company',
  })

  const openEdit = (org: Organization) => {
    setEditTarget(org)
    setEditForm({
      name: org.name,
      description: org.description ?? '',
      industry: org.industry ?? '',
      size: org.size ?? '',
      location: org.location ?? '',
      website: org.website ?? '',
      type: org.type ?? 'company',
    })
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTarget) return
    setSaving(true)
    try {
      await OrganizationService.update(editTarget.id, editForm as any)
      toast.success('Organization updated')
      setEditTarget(null)
    } catch { toast.error('Failed to update') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await OrganizationService.delete(deleteTarget.id)
      toast.success('Organization deleted')
      setDeleteTarget(null)
    } catch { toast.error('Failed to delete') }
    finally { setDeleting(false) }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex justify-end">
        <button onClick={() => setCreateOpen(true)} className="btn btn-primary">
          <Plus size={16} /> New Organization
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {organizations.map(org => {
          const isOwner = org.ownerId === currentUser?.uid
          const isCurrent = org.id === currentOrg?.id
          const isPersonal = org.id.startsWith('personal_')
          const typeLabel = ORG_TYPES.find(t => t.value === org.type)?.label
          return (
            <div key={org.id} className={`card p-5 hover:shadow-lg transition-all flex flex-col gap-4 ${isCurrent ? 'ring-2 ring-primary-500' : ''}`}>
              {/* Header */}
              <div className="flex items-start gap-3">
                <Avatar name={org.name} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate text-sm">{org.name}</h3>
                    {isOwner && <Crown size={13} className="text-amber-500 flex-shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {isCurrent && <Badge label="Active" color="bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300" size="sm" />}
                    {isPersonal && <Badge label="Personal" color="bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" size="sm" />}
                    {typeLabel && !isPersonal && <Badge label={typeLabel} color={TYPE_COLORS[org.type ?? 'other']} size="sm" />}
                  </div>
                </div>
              </div>

              {/* Description */}
              {org.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 -mt-1">
                  {org.description}
                </p>
              )}

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                {org.industry && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Briefcase size={11} className="flex-shrink-0 text-slate-400" />
                    <span className="truncate">{org.industry}</span>
                  </div>
                )}
                {org.size && (
                  <div className="flex items-center gap-1.5">
                    <Users size={11} className="flex-shrink-0 text-slate-400" />
                    <span>{org.size} members</span>
                  </div>
                )}
                {org.location && (
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin size={11} className="flex-shrink-0 text-slate-400" />
                    <span className="truncate">{org.location}</span>
                  </div>
                )}
                {org.website && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Globe size={11} className="flex-shrink-0 text-slate-400" />
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate text-primary-500 hover:underline"
                      onClick={e => e.stopPropagation()}
                    >
                      {org.website.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400">{formatDate(org.createdAt)}</span>
                <div className="flex gap-1.5">
                  {!isCurrent && (
                    <button onClick={() => switchOrganization(org.id)} className="btn btn-secondary py-1 px-2.5 text-xs">
                      <Check size={12} /> Switch
                    </button>
                  )}
                  {isOwner && !isPersonal && (
                    <>
                      <button onClick={() => openEdit(org)} className="btn btn-secondary py-1 px-2"><Pencil size={12} /></button>
                      <button onClick={() => setDeleteTarget(org)} className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={12} /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Create modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Organization" description="Set up a new workspace for your team" size="lg">
        <CreateOrganizationForm onSuccess={() => setCreateOpen(false)} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Organization" size="lg">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Name *</label>
            <input className="input" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={2} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Industry</label>
              <Select
                value={editForm.industry}
                onChange={v => setEditForm(f => ({ ...f, industry: v }))}
                options={INDUSTRIES.map(i => ({ value: i, label: i }))}
                placeholder="Select industry…"
              />
            </div>
            <div>
              <label className="label">Team Size</label>
              <Select
                value={editForm.size}
                onChange={v => setEditForm(f => ({ ...f, size: v }))}
                options={SIZES.map(s => ({ value: s, label: s }))}
                placeholder="Select size…"
              />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} placeholder="City, Country" />
            </div>
            <div>
              <label className="label">Website</label>
              <input className="input" type="url" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} placeholder="https://…" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setEditTarget(null)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Update'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Organization" message={`Permanently delete "${deleteTarget?.name}" and all its data?`} confirmLabel="Delete" loading={deleting} />
    </div>
  )
}
