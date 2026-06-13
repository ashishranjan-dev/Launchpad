import { useState, useEffect, useMemo } from 'react'
import { TaskService, ProjectService, CategoryService, MemberService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatDate } from '@/utils/helpers'
import {
  ClipboardList, Plus, Pencil, Trash2, Search, X,
  ChevronLeft, ChevronRight, Copy,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { Task, Project, Category, OrganizationMember, Priority, TaskStatus } from '@/types'

const PAGE_SIZE = 15

const PRIORITY_OPTS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high',     label: 'High'     },
  { value: 'medium',   label: 'Medium'   },
  { value: 'low',      label: 'Low'      },
]

const STATUS_OPTS = [
  { value: 'todo',        label: 'To Do'       },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done',        label: 'Done'        },
  { value: 'blocked',     label: 'Blocked'     },
]

const PRIORITY_STYLE: Record<Priority, string> = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  high:     'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  medium:   'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  low:      'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
}

const STATUS_STYLE: Record<TaskStatus, string> = {
  todo:        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  done:        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  blocked:     'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
}

const emptyForm = {
  title: '', description: '', projectId: '', categoryId: '',
  priority: 'medium' as Priority, status: 'todo' as TaskStatus,
  assignedTo: '', dueDate: '',
}

export default function Tasks() {
  const { currentOrg, canEdit, canAdmin } = useOrganization()
  const { currentUser } = useAuth()

  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [isDuplicate, setIsDuplicate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [filterProject, setFilterProject] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [page, setPage] = useState(1)

  const orgId = currentOrg?.id

  useEffect(() => {
    if (!orgId) return
    setLoading(true)
    const u1 = TaskService.subscribe(orgId, items => {
      setTasks(items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)))
      setLoading(false)
    })
    const u2 = ProjectService.subscribe(orgId, items =>
      setProjects(items.sort((a, b) => a.name.localeCompare(b.name))))
    const u3 = CategoryService.subscribe(orgId, setCategories)
    const u4 = MemberService.subscribeMembers(orgId, setMembers)
    return () => { u1(); u2(); u3(); u4() }
  }, [orgId])

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? '—'
  const catName = (id: string) => categories.find(c => c.id === id)?.name ?? '—'
  const memberName = (id: string) => members.find(m => m.userId === id)?.userName ?? id.slice(0, 8)

  const catOptions = (projectId: string) =>
    categories.filter(c => c.projectId === projectId).map(c => ({ value: c.id, label: c.name }))

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false
      if (filterProject && t.projectId !== filterProject) return false
      if (filterStatus && t.status !== filterStatus) return false
      if (filterPriority && t.priority !== filterPriority) return false
      return true
    })
  }, [tasks, search, filterProject, filterStatus, filterPriority])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => { setPage(1) }, [search, filterProject, filterStatus, filterPriority])

  const openCreate = () => {
    setEditing(null); setIsDuplicate(false); setForm(emptyForm); setModalOpen(true)
  }
  const openEdit = (t: Task) => {
    setEditing(t); setIsDuplicate(false)
    setForm({
      title: t.title, description: t.description, projectId: t.projectId,
      categoryId: t.categoryId, priority: t.priority, status: t.status,
      assignedTo: t.assignedTo ?? '', dueDate: '',
    })
    setModalOpen(true)
  }
  const openDuplicate = (t: Task) => {
    setEditing(null); setIsDuplicate(true)
    setForm({
      title: 'Copy of ' + t.title, description: t.description, projectId: t.projectId,
      categoryId: t.categoryId, priority: t.priority, status: 'todo',
      assignedTo: '', dueDate: '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser || !orgId || !form.title.trim() || !form.projectId) return
    setSaving(true)
    try {
      const data = {
        title: form.title.trim(),
        description: form.description.trim(),
        projectId: form.projectId,
        categoryId: form.categoryId,
        priority: form.priority,
        status: form.status,
        assignedTo: form.assignedTo || null,
        dueDate: null,
      }
      if (editing) {
        await TaskService.update(editing.id, data)
        toast.success('Task updated')
      } else {
        await TaskService.create(orgId, currentUser.uid, data)
        toast.success(isDuplicate ? 'Task duplicated' : 'Task created')
      }
      setModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await TaskService.delete(deleteTarget.id)
      toast.success('Task deleted')
      setDeleteTarget(null)
    } catch { toast.error('Failed to delete') }
    finally { setDeleting(false) }
  }

  const clearFilters = () => { setSearch(''); setFilterProject(''); setFilterStatus(''); setFilterPriority('') }
  const hasFilters = !!(search || filterProject || filterStatus || filterPriority)

  const projectOpts = projects.map(p => ({ value: p.id, label: p.name }))
  const memberOpts = members.map(m => ({ value: m.userId, label: m.userName ?? m.userEmail ?? m.userId }))

  if (loading) return <PageSpinner />

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input className="input pl-8 pr-8 py-2 text-sm w-full" placeholder="Search tasks…" value={search}
            onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={13} /></button>}
        </div>
        <div className="w-40">
          <Select value={filterProject} onChange={setFilterProject} options={projectOpts} placeholder="All projects" />
        </div>
        <div className="flex gap-1">
          {STATUS_OPTS.map(s => (
            <button key={s.value} onClick={() => setFilterStatus(filterStatus === s.value ? '' : s.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterStatus === s.value ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}>{s.label}</button>
          ))}
        </div>
        <div className="flex gap-1">
          {PRIORITY_OPTS.map(p => (
            <button key={p.value} onClick={() => setFilterPriority(filterPriority === p.value ? '' : p.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterPriority === p.value ? 'bg-violet-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}>{p.label}</button>
          ))}
        </div>
        {hasFilters && (
          <button onClick={clearFilters} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors">
            <X size={12} /> Clear
          </button>
        )}
        {(canEdit || canAdmin) && (
          <button onClick={openCreate} className="btn btn-primary ml-auto">
            <Plus size={16} /> New Task
          </button>
        )}
      </div>
      <div className="text-xs text-slate-400">
        {filtered.length === tasks.length ? `${tasks.length} task${tasks.length !== 1 ? 's' : ''}` : `${filtered.length} of ${tasks.length} tasks`}
      </div>
      {tasks.length === 0 ? (
        <div className="card p-12 flex flex-col items-center gap-3 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
            <ClipboardList size={28} className="text-primary-500" />
          </div>
          <p className="font-semibold text-slate-700 dark:text-slate-300">No tasks yet</p>
          <p className="text-sm text-slate-400 max-w-xs">Create tasks to track work items alongside test cases and issues.</p>
          {(canEdit || canAdmin) && (
            <button onClick={openCreate} className="btn btn-primary mt-1"><Plus size={15} /> New Task</button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 flex flex-col items-center gap-2 text-center">
          <Search size={22} className="text-slate-300" />
          <p className="font-semibold text-slate-500 dark:text-slate-400">No tasks match your filters</p>
          <button onClick={clearFilters} className="text-xs text-primary-500 hover:underline mt-1">Clear filters</button>
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="table-th">Title</th>
                  <th className="table-th w-32">Project</th>
                  <th className="table-th w-32">Category</th>
                  <th className="table-th w-24">Priority</th>
                  <th className="table-th w-28">Status</th>
                  <th className="table-th w-28">Assigned</th>
                  <th className="table-th w-28">Created</th>
                  <th className="table-th w-20" />
                </tr>
              </thead>
              <tbody>
                {paginated.map(t => (
                  <tr key={t.id} className="border-b last:border-b-0 border-slate-50 dark:border-slate-800/60 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <ClipboardList size={13} className="text-slate-400 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200 text-sm line-clamp-1">{t.title}</p>
                          {t.description && <p className="text-xs text-slate-400 line-clamp-1">{t.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="table-td text-xs text-slate-500 dark:text-slate-400">{projectName(t.projectId)}</td>
                    <td className="table-td text-xs text-slate-500 dark:text-slate-400">{catName(t.categoryId)}</td>
                    <td className="table-td">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${PRIORITY_STYLE[t.priority]}`}>
                        {t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
                      </span>
                    </td>
                    <td className="table-td">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${STATUS_STYLE[t.status]}`}>
                        {STATUS_OPTS.find(s => s.value === t.status)?.label ?? t.status}
                      </span>
                    </td>
                    <td className="table-td text-xs text-slate-500 dark:text-slate-400">
                      {t.assignedTo ? memberName(t.assignedTo) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatDate(t.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        {(canEdit || canAdmin) && (
                          <>
                            <button onClick={() => openEdit(t)} className="btn btn-ghost py-1 px-1.5 text-slate-400 hover:text-primary-500">
                              <Pencil size={12} />
                            </button>
                            <button onClick={() => openDuplicate(t)} className="btn btn-ghost py-1 px-1.5 text-slate-400 hover:text-primary-500">
                              <Copy size={12} />
                            </button>
                          </>
                        )}
                        {canAdmin && (
                          <button onClick={() => setDeleteTarget(t)} className="btn btn-ghost py-1 px-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn btn-secondary py-1.5 px-2 disabled:opacity-40"><ChevronLeft size={13} /></button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => Math.abs(p - page) <= 2).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${p === page ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                    {p}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="btn btn-secondary py-1.5 px-2 disabled:opacity-40"><ChevronRight size={13} /></button>
              </div>
            </div>
          )}
        </>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : isDuplicate ? 'Duplicate Task' : 'New Task'}
        size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          {isDuplicate && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-700 dark:text-blue-300">
              <Copy size={12} /> Duplicating from an existing task — adjust as needed.
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Title *</label>
              <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title" required />
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input resize-none" rows={2} value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What needs to be done?" />
            </div>
            <div>
              <label className="label">Project *</label>
              <Select value={form.projectId} onChange={v => setForm(f => ({ ...f, projectId: v, categoryId: '' }))} options={projectOpts} placeholder="Select project…" />
            </div>
            <div>
              <label className="label">Category</label>
              <Select value={form.categoryId} onChange={v => setForm(f => ({ ...f, categoryId: v }))} options={catOptions(form.projectId)} placeholder="Select category…" />
            </div>
            <div>
              <label className="label">Priority</label>
              <Select value={form.priority} onChange={v => setForm(f => ({ ...f, priority: v as Priority }))} options={PRIORITY_OPTS} placeholder="Priority…" />
            </div>
            <div>
              <label className="label">Status</label>
              <Select value={form.status} onChange={v => setForm(f => ({ ...f, status: v as TaskStatus }))} options={STATUS_OPTS} placeholder="Status…" />
            </div>
            <div className="col-span-2">
              <label className="label">Assigned To</label>
              <Select value={form.assignedTo} onChange={v => setForm(f => ({ ...f, assignedTo: v }))} options={memberOpts} placeholder="Unassigned" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving || !form.title.trim() || !form.projectId} className="btn btn-primary">
              {saving ? 'Saving…' : editing ? 'Save Changes' : isDuplicate ? 'Create Duplicate' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Task" message={`Delete "${deleteTarget?.title}"?`} confirmLabel="Delete" loading={deleting} />
    </div>
  )
}
