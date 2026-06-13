import { useState, useEffect } from 'react'
import { ProjectService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { PageSpinner } from '@/components/ui/Spinner'
import { getProjectStatus, formatDate } from '@/utils/helpers'
import { PROJECT_STATUSES, ENVIRONMENTS } from '@/utils/constants'
import { FolderKanban, Plus, Pencil, Trash2, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Project } from '@/types'
import { useNavigate } from 'react-router-dom'

const emptyForm = {
  name: '', description: '', version: '', environment: '', status: 'draft' as Project['status'],
}

export default function Projects() {
  const { currentOrg, canAdmin } = useOrganization()
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    if (!currentOrg) return
    return ProjectService.subscribe(currentOrg.id, items => {
      setProjects(items)
      setLoading(false)
    })
  }, [currentOrg])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (p: Project) => {
    setEditing(p)
    setForm({
      name: p.name, description: p.description, version: p.version,
      environment: p.environment, status: p.status,
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentOrg || !currentUser) return
    setSaving(true)
    try {
      if (editing) {
        await ProjectService.update(editing.id, form)
        toast.success('Project updated')
      } else {
        await ProjectService.create(currentOrg.id, currentUser.uid, {
          ...form, startDate: null, targetDate: null,
        })
        toast.success('Project created')
      }
      setModalOpen(false)
    } catch { toast.error('Failed to save project') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await ProjectService.delete(deleteTarget.id)
      toast.success('Project deleted')
      setDeleteTarget(null)
    } catch { toast.error('Failed to delete project') }
    finally { setDeleting(false) }
  }

  if (loading) return <PageSpinner />

  const filtered = statusFilter === 'all' ? projects : projects.filter(p => p.status === statusFilter)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setStatusFilter('all')} className={`btn ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'} py-1.5 px-3`}>All</button>
          {PROJECT_STATUSES.map(s => (
            <button key={s.value} onClick={() => setStatusFilter(s.value)} className={`btn ${statusFilter === s.value ? 'btn-primary' : 'btn-secondary'} py-1.5 px-3`}>
              {s.label}
            </button>
          ))}
        </div>
        {canAdmin && (
          <button onClick={openCreate} className="btn btn-primary">
            <Plus size={16} /> New Project
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={FolderKanban} title="No projects yet" description="Create your first project to get started" action={canAdmin ? <button onClick={openCreate} className="btn btn-primary"><Plus size={16} /> New Project</button> : undefined} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(p => {
            const st = getProjectStatus(p.status)
            return (
              <div key={p.id} className="card p-5 hover:shadow-md transition-shadow group">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate pr-2">{p.name}</h3>
                  <Badge label={st.label} color={st.color} />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2 min-h-[40px]">{p.description || 'No description'}</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
                  <div><span className="font-medium">Version:</span> {p.version || '—'}</div>
                  <div><span className="font-medium">Env:</span> {p.environment || '—'}</div>
                  <div className="col-span-2"><span className="font-medium">Created:</span> {formatDate(p.createdAt)}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => navigate(`/projects/${p.id}`)} className="btn btn-secondary flex-1 py-1.5 text-xs">
                    <ExternalLink size={13} /> View
                  </button>
                  {canAdmin && <>
                    <button onClick={() => openEdit(p)} className="btn btn-secondary py-1.5 px-2.5"><Pencil size={13} /></button>
                    <button onClick={() => setDeleteTarget(p)} className="btn btn-ghost py-1.5 px-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={13} /></button>
                  </>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Project' : 'New Project'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Name *</label>
              <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Project name" />
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input resize-none" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Project description…" />
            </div>
            <div>
              <label className="label">Version</label>
              <input className="input" value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} placeholder="e.g. 1.0.0" />
            </div>
            <div>
              <label className="label">Environment</label>
              <select className="input" value={form.environment} onChange={e => setForm({ ...form, environment: e.target.value })}>
                <option value="">Select…</option>
                {ENVIRONMENTS.map(env => <option key={env} value={env}>{env}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Project['status'] })}>
                {PROJECT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  )
}
