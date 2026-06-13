import { useState, useEffect } from 'react'
import { IssueService, ProjectService, MemberService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { PageSpinner } from '@/components/ui/Spinner'
import { getSeverity, getIssueStatus, timeAgo } from '@/utils/helpers'
import { SEVERITIES, ISSUE_STATUSES } from '@/utils/constants'
import { Bug, Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Issue, Project, OrganizationMember } from '@/types'

const emptyForm = { title: '', description: '', projectId: '', severity: 'medium' as Issue['severity'], status: 'open' as Issue['status'], assignedTo: '', testCaseId: '' }

export default function Issues() {
  const { currentOrg, canAdmin, canEdit } = useOrganization()
  const { currentUser } = useAuth()
  const [issues, setIssues] = useState<Issue[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Issue | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Issue | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterSeverity, setFilterSeverity] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!currentOrg) return
    const u1 = IssueService.subscribe(currentOrg.id, items => { setIssues(items); setLoading(false) })
    const u2 = ProjectService.subscribe(currentOrg.id, setProjects)
    const u3 = MemberService.subscribeMembers(currentOrg.id, setMembers)
    return () => { u1(); u2(); u3() }
  }, [currentOrg])

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true) }
  const openEdit = (issue: Issue) => {
    setEditing(issue)
    setForm({ title: issue.title, description: issue.description, projectId: issue.projectId, severity: issue.severity, status: issue.status, assignedTo: issue.assignedTo ?? '', testCaseId: issue.testCaseId ?? '' })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentOrg || !currentUser) return
    setSaving(true)
    try {
      const data = { ...form, assignedTo: form.assignedTo || null, testCaseId: form.testCaseId || null }
      if (editing) {
        await IssueService.update(editing.id, data)
        toast.success('Issue updated')
      } else {
        await IssueService.create(currentOrg.id, currentUser.uid, data)
        toast.success('Issue created')
      }
      setModalOpen(false)
    } catch { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try { await IssueService.delete(deleteTarget.id); toast.success('Deleted'); setDeleteTarget(null) }
    catch { toast.error('Failed') }
    finally { setDeleting(false) }
  }

  if (loading) return <PageSpinner />

  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]))
  let filtered = issues
  if (filterStatus !== 'all') filtered = filtered.filter(i => i.status === filterStatus)
  if (filterSeverity !== 'all') filtered = filtered.filter(i => i.severity === filterSeverity)
  if (search) filtered = filtered.filter(i => i.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-wrap flex-1">
          <input className="input w-48 py-1.5" placeholder="Search issues…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="input w-auto py-1.5" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {ISSUE_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select className="input w-auto py-1.5" value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}>
            <option value="all">All Severities</option>
            {SEVERITIES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        {canEdit && <button onClick={openCreate} className="btn btn-primary"><Plus size={16} /> New Issue</button>}
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={Bug} title="No issues" description="No issues found for the selected filters" action={canEdit ? <button onClick={openCreate} className="btn btn-primary"><Plus size={16} /> New Issue</button> : undefined} /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(issue => {
            const sev = getSeverity(issue.severity)
            const st = getIssueStatus(issue.status)
            return (
              <div key={issue.id} className="card p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <Bug size={16} className={`mt-0.5 flex-shrink-0 ${issue.severity === 'critical' ? 'text-red-500' : issue.severity === 'high' ? 'text-orange-500' : 'text-slate-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{issue.title}</h3>
                      <Badge label={sev.label} color={sev.color} size="sm" />
                      <Badge label={st.label} color={st.color} size="sm" />
                    </div>
                    {issue.description && <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 line-clamp-2">{issue.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span>{projectMap[issue.projectId] ?? '—'}</span>
                      <span>{timeAgo(issue.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {canEdit && <button onClick={() => openEdit(issue)} className="btn btn-ghost py-1 px-2"><Pencil size={13} /></button>}
                    {canAdmin && <button onClick={() => setDeleteTarget(issue)} className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={13} /></button>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Issue' : 'New Issue'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Issue title" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue…" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Project *</label>
              <select className="input" value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} required>
                <option value="">Select…</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Severity</label>
              <select className="input" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Issue['severity'] })}>
                {SEVERITIES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Issue['status'] })}>
                {ISSUE_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Assigned To</label>
              <select className="input" value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.userId} value={m.userId}>{m.userEmail ?? m.userId}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Issue" message={`Delete "${deleteTarget?.title}"?`} confirmLabel="Delete" loading={deleting} />
    </div>
  )
}
