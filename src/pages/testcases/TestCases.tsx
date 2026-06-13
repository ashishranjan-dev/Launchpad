import { useState, useEffect } from 'react'
import { TestCaseService, ProjectService, CategoryService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { PageSpinner } from '@/components/ui/Spinner'
import { Select } from '@/components/ui/Select'
import { getPriority } from '@/utils/helpers'
import { PRIORITIES } from '@/utils/constants'
import { TestTube2, Plus, Pencil, Trash2, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import type { TestCase, Project, Category } from '@/types'

const emptyForm = {
  title: '', description: '', categoryId: '', projectId: '',
  priority: 'medium' as TestCase['priority'], expectedResult: '', notes: '',
}

export default function TestCases() {
  const { currentOrg, canAdmin, canEdit } = useOrganization()
  const { currentUser } = useAuth()
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<TestCase | null>(null)
  const [isDuplicate, setIsDuplicate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TestCase | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [filterProject, setFilterProject] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!currentOrg) return
    const u1 = TestCaseService.subscribe(currentOrg.id, items => { setTestCases(items); setLoading(false) })
    const u2 = ProjectService.subscribe(currentOrg.id, setProjects)
    const u3 = CategoryService.subscribe(currentOrg.id, setCategories)
    return () => { u1(); u2(); u3() }
  }, [currentOrg])

  const openCreate = () => {
    setEditing(null); setIsDuplicate(false); setForm(emptyForm); setModalOpen(true)
  }

  const openEdit = (tc: TestCase) => {
    setEditing(tc)
    setIsDuplicate(false)
    setForm({ title: tc.title, description: tc.description, categoryId: tc.categoryId, projectId: tc.projectId, priority: tc.priority, expectedResult: tc.expectedResult, notes: tc.notes })
    setModalOpen(true)
  }

  const openDuplicate = (tc: TestCase) => {
    setEditing(null)
    setIsDuplicate(true)
    setForm({ title: 'Copy of ' + tc.title, description: tc.description, categoryId: tc.categoryId, projectId: tc.projectId, priority: tc.priority, expectedResult: tc.expectedResult, notes: tc.notes })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentOrg || !currentUser) return
    setSaving(true)
    try {
      if (editing) {
        await TestCaseService.update(editing.id, form)
        toast.success('Test case updated')
      } else {
        await TestCaseService.create(currentOrg.id, currentUser.uid, form)
        toast.success(isDuplicate ? 'Test case duplicated' : 'Test case created')
      }
      setModalOpen(false)
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try { await TestCaseService.delete(deleteTarget.id); toast.success('Deleted'); setDeleteTarget(null) }
    catch { toast.error('Failed') }
    finally { setDeleting(false) }
  }

  if (loading) return <PageSpinner />

  const filteredCats = form.projectId
    ? categories.filter(c => c.projectId === form.projectId)
    : categories

  const projectFilterOptions = [{ value: 'all', label: 'All Projects' }, ...projects.map(p => ({ value: p.id, label: p.name }))]
  const priorityFilterOptions = [{ value: 'all', label: 'All Priorities' }, ...PRIORITIES.map(p => ({ value: p.value, label: p.label }))]
  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]))
  const categoryMap = Object.fromEntries(categories.map(c => [c.id, c.name]))

  let filtered = testCases
  if (filterProject !== 'all') filtered = filtered.filter(tc => tc.projectId === filterProject)
  if (filterPriority !== 'all') filtered = filtered.filter(tc => tc.priority === filterPriority)
  if (search) filtered = filtered.filter(tc => tc.title.toLowerCase().includes(search.toLowerCase()))

  const modalTitle = editing ? 'Edit Test Case' : isDuplicate ? 'Duplicate Test Case' : 'New Test Case'

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-wrap flex-1 items-center">
          <input
            className="input w-48 py-1.5"
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="w-44">
            <Select value={filterProject} onChange={setFilterProject} options={projectFilterOptions} placeholder="All Projects" />
          </div>
          <div className="w-40">
            <Select value={filterPriority} onChange={setFilterPriority} options={priorityFilterOptions} placeholder="All Priorities" />
          </div>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="btn btn-primary">
            <Plus size={16} /> New Test Case
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={TestTube2}
            title="No test cases"
            description="Create test cases to start testing"
            action={canEdit ? <button onClick={openCreate} className="btn btn-primary"><Plus size={16} /> New Test Case</button> : undefined}
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="table-th">Title</th>
                <th className="table-th">Project</th>
                <th className="table-th">Category</th>
                <th className="table-th">Priority</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(tc => {
                const prio = getPriority(tc.priority)
                return (
                  <tr key={tc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="table-td">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{tc.title}</p>
                      {tc.description && (
                        <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{tc.description}</p>
                      )}
                    </td>
                    <td className="table-td">{projectMap[tc.projectId] ?? '-'}</td>
                    <td className="table-td">{categoryMap[tc.categoryId] ?? '-'}</td>
                    <td className="table-td"><Badge label={prio.label} color={prio.color} /></td>
                    <td className="table-td text-right">
                      <div className="flex gap-1 justify-end">
                        {canEdit && (
                          <button onClick={() => openDuplicate(tc)} title="Duplicate" className="btn btn-ghost py-1 px-2 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400">
                            <Copy size={14} />
                          </button>
                        )}
                        {canEdit && (
                          <button onClick={() => openEdit(tc)} title="Edit" className="btn btn-ghost py-1 px-2">
                            <Pencil size={14} />
                          </button>
                        )}
                        {canAdmin && (
                          <button onClick={() => setDeleteTarget(tc)} title="Delete" className="btn btn-ghost py-1 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={modalTitle} size="xl">
        {isDuplicate && (
          <div className="flex items-center gap-2 px-4 py-2.5 mb-2 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800/40">
            <Copy size={13} className="text-primary-500 flex-shrink-0" />
            <p className="text-xs text-primary-700 dark:text-primary-300">
              Duplicated from an existing test case. Edit the details and save to create a new one.
            </p>
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Title *</label>
              <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Test case title" autoFocus />
            </div>
            <div>
              <label className="label">Project *</label>
              <Select value={form.projectId} onChange={v => setForm({ ...form, projectId: v, categoryId: '' })} options={projects.map(p => ({ value: p.id, label: p.name }))} placeholder="Select project..." />
            </div>
            <div>
              <label className="label">Category *</label>
              <Select value={form.categoryId} onChange={v => setForm({ ...form, categoryId: v })} options={filteredCats.map(c => ({ value: c.id, label: c.name }))} placeholder="Select category..." />
            </div>
            <div>
              <label className="label">Priority</label>
              <Select value={form.priority} onChange={v => setForm({ ...form, priority: v as TestCase['priority'] })} options={PRIORITIES.map(p => ({ value: p.value, label: p.label }))} placeholder="Select priority..." />
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input resize-none" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Steps to reproduce or test description..." />
            </div>
            <div className="col-span-2">
              <label className="label">Expected Result *</label>
              <textarea className="input resize-none" rows={2} value={form.expectedResult} onChange={e => setForm({ ...form, expectedResult: e.target.value })} required placeholder="What should happen..." />
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea className="input resize-none" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Saving...' : editing ? 'Update' : isDuplicate ? 'Create Duplicate' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Delete Test Case" message={'Delete "' + deleteTarget?.title + '"?'} confirmLabel="Delete" loading={deleting} />
    </div>
  )
}
