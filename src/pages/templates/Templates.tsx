import { useState, useEffect, useRef, useMemo } from 'react'
import { TemplateService, ProjectService, TestCaseService, IssueService, TaskService, CategoryService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Select } from '@/components/ui/Select'
import { formatDate } from '@/utils/helpers'
import {
  Plus, Pencil, Trash2, LayoutTemplate, TestTube2, Bug, ClipboardList,
  ChevronDown, ChevronRight, GripVertical, ArrowRight, X,
  Search, ChevronLeft, SlidersHorizontal,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  TestTemplate, TemplateItem, ItemType,
  Project, TestCase, Issue, Task, Category,
} from '@/types'

const PAGE_SIZE = 10

function ItemIcon({ type, size = 13 }: { type: ItemType; size?: number }) {
  if (type === 'testCase') return <TestTube2 size={size} className="text-primary-500 flex-shrink-0" />
  if (type === 'issue')    return <Bug size={size} className="text-rose-500 flex-shrink-0" />
  return                          <ClipboardList size={size} className="text-amber-500 flex-shrink-0" />
}

const TYPE_LABEL: Record<ItemType, string> = {
  testCase: 'Test Case', issue: 'Issue', task: 'Task',
}

const TYPE_BADGE: Record<ItemType, string> = {
  testCase: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  issue:    'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  task:     'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
}

type DragSource = { type: ItemType; id: string; from: 'available' | 'selected'; index: number }

type AnyItem = { id: string; title: string; categoryId: string; priority: string; _type: ItemType }

function toAny(type: ItemType, item: TestCase | Issue | Task): AnyItem {
  return {
    id: item.id,
    title: type === 'testCase' ? (item as TestCase).title
         : type === 'issue'    ? (item as Issue).title
         :                       (item as Task).title,
    categoryId: type === 'testCase' ? (item as TestCase).categoryId
              : type === 'task'     ? (item as Task).categoryId
              :                       '',
    priority: type === 'issue' ? (item as Issue).severity : (item as any).priority ?? 'medium',
    _type: type,
  }
}

export default function Templates() {
  const { currentOrg, canEdit, canAdmin } = useOrganization()
  const { currentUser } = useAuth()

  const [templates, setTemplates] = useState<TestTemplate[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [issues, setIssues] = useState<Issue[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<TestTemplate | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TestTemplate | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [form, setForm] = useState({ name: '', description: '', projectId: '', items: [] as TemplateItem[] })
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // List filters + pagination
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<ItemType | ''>('')
  const [page, setPage] = useState(1)

  // DnD
  const [dragging, setDragging] = useState<DragSource | null>(null)
  const [dropSide, setDropSide] = useState<'available' | 'selected' | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)

  // Available panel tab
  const [availTab, setAvailTab] = useState<ItemType>('testCase')

  const orgId = currentOrg?.id

  useEffect(() => {
    if (!orgId) return
    const u1 = TemplateService.subscribe(orgId, items =>
      setTemplates(items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))))
    const u2 = ProjectService.subscribe(orgId, items =>
      setProjects(items.sort((a, b) => a.name.localeCompare(b.name))))
    const u3 = TestCaseService.subscribe(orgId, setTestCases)
    const u4 = IssueService.subscribe(orgId, setIssues)
    const u5 = TaskService.subscribe(orgId, setTasks)
    const u6 = CategoryService.subscribe(orgId, setCategories)
    return () => { u1(); u2(); u3(); u4(); u5(); u6() }
  }, [orgId])

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? '—'
  const catName = (id: string) => categories.find(c => c.id === id)?.name ?? ''

  // All items for the selected project, resolved
  const allItemsForProject: AnyItem[] = useMemo(() => {
    if (!form.projectId) return []
    const tc = testCases.filter(t => t.projectId === form.projectId).map(t => toAny('testCase', t))
    const is = issues.filter(i => i.projectId === form.projectId).map(i => toAny('issue', i))
    const ta = tasks.filter(t => t.projectId === form.projectId).map(t => toAny('task', t))
    return [...tc, ...is, ...ta]
  }, [form.projectId, testCases, issues, tasks])

  const selectedKeys = new Set(form.items.map(i => `${i.type}:${i.id}`))
  const availableItems = allItemsForProject.filter(i => !selectedKeys.has(`${i._type}:${i.id}`))
  const availByTab = availableItems.filter(i => i._type === availTab)

  const selectedItems: AnyItem[] = form.items.map(fi => {
    const found = allItemsForProject.find(a => a._type === fi.type && a.id === fi.id)
    return found ?? { id: fi.id, title: '(unknown)', categoryId: '', priority: 'low', _type: fi.type }
  })

  // Resolve template items for display
  const resolveItem = (fi: TemplateItem): AnyItem => {
    const found = allItemsForProject.find(a => a._type === fi.type && a.id === fi.id)
    const tc = testCases.find(t => t.id === fi.id)
    const is = issues.find(i => i.id === fi.id)
    const ta = tasks.find(t => t.id === fi.id)
    if (fi.type === 'testCase' && tc) return toAny('testCase', tc)
    if (fi.type === 'issue' && is)    return toAny('issue', is)
    if (fi.type === 'task' && ta)     return toAny('task', ta)
    return found ?? { id: fi.id, title: '(unknown)', categoryId: '', priority: 'low', _type: fi.type }
  }

  const resetForm = () => {
    setForm({ name: '', description: '', projectId: '', items: [] })
    setDragging(null); setDropSide(null); setDropIndex(null); setAvailTab('testCase')
  }
  const openEdit = (t: TestTemplate) => {
    setEditTarget(t)
    setForm({ name: t.name, description: t.description, projectId: t.projectId, items: [...(t.items ?? [])] })
  }
  const closeModal = () => { setCreateOpen(false); setEditTarget(null); resetForm() }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser || !orgId || !form.name.trim() || !form.projectId) return
    setSaving(true)
    try {
      const data = {
        name: form.name.trim(), description: form.description.trim(),
        projectId: form.projectId, items: form.items,
      }
      if (editTarget) {
        await TemplateService.update(editTarget.id, data)
        toast.success('Template updated')
      } else {
        await TemplateService.create(orgId, currentUser.uid, data)
        toast.success('Template created')
      }
      closeModal()
    } catch (err: any) { toast.error(err?.message ?? 'Failed to save') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await TemplateService.delete(deleteTarget.id)
      toast.success('Template deleted')
      setDeleteTarget(null)
    } catch { toast.error('Failed to delete') }
    finally { setDeleting(false) }
  }

  const startDrag = (e: React.DragEvent, src: DragSource) => {
    setDragging(src); e.dataTransfer.effectAllowed = 'move'
    const g = document.createElement('div'); g.style.cssText = 'position:fixed;top:-999px'
    document.body.appendChild(g); e.dataTransfer.setDragImage(g, 0, 0); ghostRef.current = g
  }
  const endDrag = () => { ghostRef.current?.remove(); ghostRef.current = null; setDragging(null); setDropSide(null); setDropIndex(null) }

  const dropOnSelected = (atIdx?: number) => {
    if (!dragging) return
    const items = [...form.items]
    if (dragging.from === 'available') {
      items.splice(atIdx ?? items.length, 0, { type: dragging.type, id: dragging.id })
    } else {
      items.splice(dragging.index, 1)
      const ins = atIdx !== undefined ? (atIdx > dragging.index ? atIdx - 1 : atIdx) : items.length
      items.splice(ins, 0, { type: dragging.type, id: dragging.id })
    }
    setForm(f => ({ ...f, items })); endDrag()
  }
  const dropOnAvailable = () => {
    if (!dragging || dragging.from === 'available') return
    setForm(f => ({ ...f, items: f.items.filter(i => !(i.type === dragging!.type && i.id === dragging!.id)) }))
    endDrag()
  }
  const toggleItem = (a: AnyItem) => {
    const key = `${a._type}:${a.id}`
    setForm(f => ({
      ...f,
      items: selectedKeys.has(key)
        ? f.items.filter(i => !(i.type === a._type && i.id === a.id))
        : [...f.items, { type: a._type, id: a.id }],
    }))
  }

  const filteredTemplates = useMemo(() => templates.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false
    if (filterType && !(t.items ?? []).some(i => i.type === filterType)) return false
    return true
  }), [templates, search, filterType])

  const totalPages = Math.max(1, Math.ceil(filteredTemplates.length / PAGE_SIZE))
  const paginated = filteredTemplates.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  useEffect(() => setPage(1), [search, filterType])

  const isDragFromLeft = dragging?.from === 'available'
  const isDragFromRight = dragging?.from === 'selected'
  const projectOpts = projects.map(p => ({ value: p.id, label: p.name }))

  const formJSX = (
    <form onSubmit={handleSave} className="flex flex-col gap-4 h-full">
      {/* Top row */}
      <div className="grid grid-cols-3 gap-3 flex-shrink-0">
        <div>
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Template name" required />
        </div>
        <div>
          <label className="label">Description</label>
          <input className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What does this cover?" />
        </div>
        <div>
          <label className="label">Project *</label>
          <Select value={form.projectId} onChange={v => setForm(f => ({ ...f, projectId: v, items: [] }))} options={projectOpts} placeholder="Select project…" />
        </div>
      </div>

      {/* Drag panels */}
      {form.projectId ? (
        <div className="flex gap-3 flex-1 min-h-0">
          {/* Available */}
          <div
            className={`flex-1 flex flex-col rounded-xl border-2 transition-colors overflow-hidden ${
              dropSide === 'available' ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-900/10'
              : isDragFromRight ? 'border-dashed border-slate-300 dark:border-slate-600' : 'border-slate-200 dark:border-slate-700'
            }`}
            onDragOver={e => { e.preventDefault(); if (isDragFromRight) setDropSide('available') }}
            onDragLeave={() => { if (dropSide === 'available') setDropSide(null) }}
            onDrop={e => { e.preventDefault(); dropOnAvailable() }}
          >
            <div className="px-3 pt-2.5 pb-0 flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Available</span>
                <span className="text-xs text-slate-400">{availableItems.length}</span>
              </div>
              {/* Type tabs */}
              <div className="flex gap-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                {(['testCase', 'issue', 'task'] as ItemType[]).map(t => {
                  const cnt = availableItems.filter(a => a._type === t).length
                  return (
                    <button key={t} type="button" onClick={() => setAvailTab(t)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        availTab === t ? TYPE_BADGE[t] + ' !bg-opacity-100' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}>
                      <ItemIcon type={t} size={11} />
                      {TYPE_LABEL[t]}
                      {cnt > 0 && <span className="ml-0.5 opacity-60">{cnt}</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {availByTab.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-2 p-4 text-center">
                  <ItemIcon type={availTab} size={20} />
                  <p className="text-xs text-slate-400">
                    {allItemsForProject.filter(a => a._type === availTab).length === 0
                      ? `No ${TYPE_LABEL[availTab].toLowerCase()}s in this project`
                      : `All ${TYPE_LABEL[availTab].toLowerCase()}s added`}
                  </p>
                </div>
              ) : (
                availByTab.map((item, i) => (
                  <div key={item.id}
                    draggable
                    onDragStart={e => startDrag(e, { type: item._type, id: item.id, from: 'available', index: i })}
                    onDragEnd={endDrag}
                    onClick={() => toggleItem(item)}
                    className={`flex items-center gap-2 px-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 cursor-grab active:cursor-grabbing select-none transition-all group ${
                      dragging?.id === item.id && dragging.from === 'available' ? 'opacity-40' : 'hover:bg-primary-50/60 dark:hover:bg-primary-900/10'
                    }`}>
                    <GripVertical size={11} className="text-slate-300 group-hover:text-slate-400 flex-shrink-0" />
                    <ItemIcon type={item._type} />
                    <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate">{item.title}</span>
                    {item.categoryId && <span className="text-xs text-slate-400 truncate max-w-[70px]">{catName(item.categoryId)}</span>}
                    <ArrowRight size={11} className="text-slate-300 group-hover:text-primary-400 flex-shrink-0 transition-colors" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="flex flex-col items-center justify-center gap-1 flex-shrink-0">
            <div className="w-px flex-1 bg-slate-200 dark:bg-slate-700" />
            <div className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center">
              <ArrowRight size={12} className="text-slate-400" />
            </div>
            <div className="w-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          {/* Selected */}
          <div
            className={`flex-1 flex flex-col rounded-xl border-2 transition-colors overflow-hidden ${
              dropSide === 'selected' && dropIndex === null ? 'border-primary-400 bg-primary-50/20 dark:bg-primary-900/10'
              : isDragFromLeft ? 'border-dashed border-primary-300 dark:border-primary-700' : 'border-slate-200 dark:border-slate-700'
            }`}
            onDragOver={e => { e.preventDefault(); if (isDragFromLeft) { setDropSide('selected'); setDropIndex(null) } }}
            onDragLeave={e => {
              const r = e.currentTarget.getBoundingClientRect()
              if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
                setDropSide(null); setDropIndex(null)
              }
            }}
            onDrop={e => { e.preventDefault(); dropOnSelected() }}
          >
            <div className="px-3 py-2.5 bg-primary-50 dark:bg-primary-900/20 border-b border-primary-100 dark:border-primary-900/40 flex items-center justify-between flex-shrink-0">
              <span className="text-xs font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wide">Selected</span>
              <div className="flex gap-1.5">
                {(['testCase', 'issue', 'task'] as ItemType[]).map(t => {
                  const cnt = form.items.filter(i => i.type === t).length
                  if (!cnt) return null
                  return <span key={t} className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${TYPE_BADGE[t]}`}><ItemIcon type={t} size={9} />{cnt}</span>
                })}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {selectedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                    isDragFromLeft ? 'bg-primary-100 dark:bg-primary-900/30 border-2 border-dashed border-primary-400' : 'bg-slate-100 dark:bg-slate-800'
                  }`}>
                    <ArrowRight size={18} className={isDragFromLeft ? 'text-primary-500' : 'text-slate-300'} />
                  </div>
                  <p className="text-xs text-slate-400">{isDragFromLeft ? 'Drop here to add' : 'Click items or drag them here'}</p>
                </div>
              ) : (
                <>
                  <DropSlot index={0} active={dropSide === 'selected' && dropIndex === 0} visible={!!dragging}
                    onDragOver={() => { setDropSide('selected'); setDropIndex(0) }} onDrop={() => dropOnSelected(0)} />
                  {selectedItems.map((item, i) => (
                    <div key={`${item._type}:${item.id}`}>
                      <div
                        draggable
                        onDragStart={e => startDrag(e, { type: item._type, id: item.id, from: 'selected', index: i })}
                        onDragEnd={endDrag}
                        className={`flex items-center gap-2 px-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 cursor-grab active:cursor-grabbing select-none transition-all group ${
                          dragging?.id === item.id && dragging.from === 'selected' ? 'opacity-40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                        }`}
                      >
                        <span className="text-xs text-slate-300 dark:text-slate-600 w-4 text-center flex-shrink-0">{i + 1}</span>
                        <GripVertical size={11} className="text-slate-300 group-hover:text-slate-400 flex-shrink-0" />
                        <ItemIcon type={item._type} />
                        <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate">{item.title}</span>
                        <button type="button" onClick={() => toggleItem(item)}
                          className="w-5 h-5 rounded flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors flex-shrink-0">
                          <X size={11} />
                        </button>
                      </div>
                      <DropSlot index={i + 1} active={dropSide === 'selected' && dropIndex === i + 1} visible={!!dragging}
                        onDragOver={() => { setDropSide('selected'); setDropIndex(i + 1) }} onDrop={() => dropOnSelected(i + 1)} />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center">
          <p className="text-sm text-slate-400">Select a project to pick items</p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-1 border-t border-slate-100 dark:border-slate-800 flex-shrink-0">
        <button type="button" onClick={closeModal} className="btn btn-secondary">Cancel</button>
        <button type="submit" disabled={saving || !form.projectId} className="btn btn-primary">
          {saving ? 'Saving…' : editTarget ? 'Update Template' : 'Create Template'}
        </button>
      </div>
    </form>
  )

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input className="input pl-8 pr-8 py-2 text-sm w-full" placeholder="Search templates…" value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={13} /></button>}
        </div>
        <div className="flex gap-1">
          {(['testCase', 'issue', 'task'] as ItemType[]).map(t => (
            <button key={t} onClick={() => setFilterType(filterType === t ? '' : t)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterType === t ? TYPE_BADGE[t] : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}>
              <ItemIcon type={t} size={11} /> {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        {(search || filterType) && (
          <button onClick={() => { setSearch(''); setFilterType('') }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors">
            <X size={12} /> Clear
          </button>
        )}
        {canEdit && (
          <button onClick={() => { resetForm(); setCreateOpen(true) }} className="btn btn-primary ml-auto">
            <Plus size={16} /> New Template
          </button>
        )}
      </div>

      {filteredTemplates.length !== templates.length && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <SlidersHorizontal size={12} />
          <span>{filteredTemplates.length} of {templates.length} templates</span>
        </div>
      )}
      {templates.length === 0 ? (
        <div className="card p-12 flex flex-col items-center gap-3 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
            <LayoutTemplate size={28} className="text-primary-500" />
          </div>
          <p className="font-semibold text-slate-700 dark:text-slate-300">No templates yet</p>
          <p className="text-sm text-slate-400 max-w-xs">Group test cases, issues, and tasks into a reusable template for bulk execution.</p>
          {canEdit && <button onClick={() => { resetForm(); setCreateOpen(true) }} className="btn btn-primary mt-1"><Plus size={15} /> Create Template</button>}
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="card p-10 flex flex-col items-center gap-2 text-center">
          <Search size={22} className="text-slate-300" />
          <p className="font-semibold text-slate-500 dark:text-slate-400">No templates match your filters</p>
          <button onClick={() => { setSearch(''); setFilterType('') }} className="text-xs text-primary-500 hover:underline mt-1">Clear filters</button>
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="table-th">Template</th>
                  <th className="table-th w-32">Project</th>
                  <th className="table-th w-52">Item Breakdown</th>
                  <th className="table-th w-20 text-center">Total</th>
                  <th className="table-th w-28">Created</th>
                  <th className="table-th w-20" />
                </tr>
              </thead>
              <tbody>
                {paginated.map(t => {
                  const items = t.items ?? []
                  const tcCnt = items.filter(i => i.type === 'testCase').length
                  const isCnt = items.filter(i => i.type === 'issue').length
                  const taCnt = items.filter(i => i.type === 'task').length
                  const isExpanded = expandedId === t.id
                  return (
                    <>
                      <tr key={t.id} className="border-b last:border-b-0 border-slate-50 dark:border-slate-800/60 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : t.id)}>
                        <td className="table-td">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center flex-shrink-0">
                              <LayoutTemplate size={13} className="text-primary-500" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{t.name}</p>
                              {t.description && <p className="text-xs text-slate-400 line-clamp-1">{t.description}</p>}
                            </div>
                            <span className="ml-1 text-slate-300">{isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
                          </div>
                        </td>
                        <td className="table-td text-xs text-slate-500 dark:text-slate-400">{projectName(t.projectId)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {tcCnt > 0 && <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${TYPE_BADGE.testCase}`}><TestTube2 size={9} />{tcCnt} TC</span>}
                            {isCnt > 0 && <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${TYPE_BADGE.issue}`}><Bug size={9} />{isCnt} Issues</span>}
                            {taCnt > 0 && <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${TYPE_BADGE.task}`}><ClipboardList size={9} />{taCnt} Tasks</span>}
                            {items.length === 0 && <span className="text-xs text-slate-300 italic">empty</span>}
                          </div>
                        </td>
                        <td className="table-td text-center font-bold text-slate-700 dark:text-slate-300 text-sm">{items.length}</td>
                        <td className="table-td text-xs text-slate-400">{formatDate(t.createdAt)}</td>
                        <td className="table-td">
                          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                            {canEdit && <button onClick={() => openEdit(t)} className="btn btn-secondary py-1.5 px-2.5 text-xs"><Pencil size={12} /></button>}
                            {canAdmin && <button onClick={() => setDeleteTarget(t)} className="btn btn-ghost py-1.5 px-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={12} /></button>}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={t.id + '-expand'} className="border-b border-slate-50 dark:border-slate-800/60 bg-slate-50/30 dark:bg-slate-800/10">
                          <td colSpan={6} className="px-5 py-3">
                            {items.length === 0 ? (
                              <p className="text-xs text-slate-400 italic">No items in this template.</p>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {items.map((fi, idx) => {
                                  const res = resolveItem(fi)
                                  return (
                                    <span key={idx} className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium ${TYPE_BADGE[fi.type]}`}>
                                      <ItemIcon type={fi.type} size={10} />
                                      {res.title}
                                    </span>
                                  )
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Page {page} of {totalPages} ({filteredTemplates.length} templates)</span>
              <div className="flex gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn btn-secondary py-1.5 px-2 disabled:opacity-40"><ChevronLeft size={13} /></button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => Math.abs(p - page) <= 2).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${p === page ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>{p}</button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="btn btn-secondary py-1.5 px-2 disabled:opacity-40"><ChevronRight size={13} /></button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal open={createOpen} onClose={closeModal} title="New Template" description="Drag items from any type to build your template" size="full">
        {formJSX}
      </Modal>
      <Modal open={!!editTarget} onClose={closeModal} title="Edit Template" size="full">
        {formJSX}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Template" message={`Delete "${deleteTarget?.name}"? This won't affect the items.`}
        confirmLabel="Delete" loading={deleting} />
    </div>
  )
}

function DropSlot({ index, active, visible, onDragOver, onDrop }: {
  index: number; active: boolean; visible: boolean
  onDragOver: () => void; onDrop: () => void
}) {
  return (
    <div style={{ height: active ? 34 : visible ? 5 : 2 }}
      className={`transition-all mx-2 rounded-lg flex items-center justify-center ${active ? 'bg-primary-100 dark:bg-primary-900/30 border-2 border-dashed border-primary-400' : ''}`}
      onDragOver={e => { e.preventDefault(); e.stopPropagation(); onDragOver() }}
      onDrop={e => { e.preventDefault(); e.stopPropagation(); onDrop() }}>
      {active && <Plus size={12} className="text-primary-400" />}
    </div>
  )
}
