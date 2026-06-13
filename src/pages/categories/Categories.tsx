import { useState, useEffect } from 'react'
import { CategoryService, ProjectService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { Tag, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Category, Project } from '@/types'
import { formatDate } from '@/utils/helpers'

export default function Categories() {
  const { currentOrg, canAdmin } = useOrganization()
  const [categories, setCategories] = useState<Category[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [projectId, setProjectId] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [filterProject, setFilterProject] = useState('all')

  useEffect(() => {
    if (!currentOrg) return
    const u1 = CategoryService.subscribe(currentOrg.id, items => { setCategories(items); setLoading(false) })
    const u2 = ProjectService.subscribe(currentOrg.id, setProjects)
    return () => { u1(); u2() }
  }, [currentOrg])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentOrg || !name.trim() || !projectId) return
    setSaving(true)
    try {
      await CategoryService.create(currentOrg.id, { name: name.trim(), projectId })
      toast.success('Category created')
      setModalOpen(false)
      setName('')
      setProjectId('')
    } catch { toast.error('Failed to create category') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await CategoryService.delete(deleteTarget.id)
      toast.success('Category deleted')
      setDeleteTarget(null)
    } catch { toast.error('Failed to delete') }
    finally { setDeleting(false) }
  }

  if (loading) return <PageSpinner />

  const filtered = filterProject === 'all' ? categories : categories.filter(c => c.projectId === filterProject)
  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]))

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <select className="input w-auto py-1.5" value={filterProject} onChange={e => setFilterProject(e.target.value)}>
            <option value="all">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {canAdmin && (
          <button onClick={() => setModalOpen(true)} className="btn btn-primary">
            <Plus size={16} /> New Category
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={Tag} title="No categories" description="Create categories to organize test cases" action={canAdmin ? <button onClick={() => setModalOpen(true)} className="btn btn-primary"><Plus size={16} /> New Category</button> : undefined} />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="table-th">Name</th>
                <th className="table-th">Project</th>
                <th className="table-th">Created</th>
                {canAdmin && <th className="table-th text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(cat => (
                <tr key={cat.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="table-td font-medium text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-2"><Tag size={14} className="text-primary-500" />{cat.name}</div>
                  </td>
                  <td className="table-td">{projectMap[cat.projectId] ?? '—'}</td>
                  <td className="table-td">{formatDate(cat.createdAt)}</td>
                  {canAdmin && (
                    <td className="table-td text-right">
                      <button onClick={() => setDeleteTarget(cat)} className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={14} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Category">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Project *</label>
            <select className="input" value={projectId} onChange={e => setProjectId(e.target.value)} required>
              <option value="">Select project…</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category Name *</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Authentication, Payments, UI…" required />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Creating…' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Category" message={`Delete "${deleteTarget?.name}"?`} confirmLabel="Delete" loading={deleting} />
    </div>
  )
}
