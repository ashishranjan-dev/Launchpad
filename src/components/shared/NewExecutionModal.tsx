import { useState, useEffect } from 'react'
import { ExecutionService, ProjectService, TemplateService, TestCaseService, IssueService, TaskService, CategoryService } from '@/services'
import { writeBatch, doc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '@/firebase/config'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { TestTube2, LayoutTemplate, Bug, ClipboardList } from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  Project, TestCase, Issue, Task, TestTemplate, Category, ItemType,
} from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  onCreated: (runId: string) => void
}

type Step = 'type' | 'singleKind' | 'config'
type RunType = 'single' | 'template'

const SINGLE_KINDS: { type: ItemType; label: string; desc: string; icon: React.ReactNode }[] = [
  { type: 'testCase', label: 'Test Case',  desc: 'Execute and record result of one test case',  icon: <TestTube2 size={20} className="text-primary-500" /> },
  { type: 'issue',    label: 'Issue',      desc: 'Verify a fix and record outcome',              icon: <Bug size={20} className="text-rose-500" /> },
  { type: 'task',     label: 'Task',       desc: 'Execute a tracked task and mark its result',   icon: <ClipboardList size={20} className="text-amber-500" /> },
]

export function NewExecutionModal({ open, onClose, onCreated }: Props) {
  const { currentOrg } = useOrganization()
  const { currentUser } = useAuth()

  const [step, setStep] = useState<Step>('type')
  const [runType, setRunType] = useState<RunType>('single')
  const [singleKind, setSingleKind] = useState<ItemType>('testCase')

  const [projects, setProjects] = useState<Project[]>([])
  const [templates, setTemplates] = useState<TestTemplate[]>([])
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [issues, setIssues] = useState<Issue[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const [selectedProject, setSelectedProject] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [selectedItem, setSelectedItem] = useState('')
  const [runName, setRunName] = useState('')
  const [loading, setLoading] = useState(false)

  const orgId = currentOrg?.id

  useEffect(() => {
    if (!open || !orgId) return
    const unsubs = [
      ProjectService.subscribe(orgId, items => setProjects(items.sort((a, b) => a.name.localeCompare(b.name)))),
      TemplateService.subscribe(orgId, setTemplates),
      TestCaseService.subscribe(orgId, setTestCases),
      IssueService.subscribe(orgId, setIssues),
      TaskService.subscribe(orgId, setTasks),
      CategoryService.subscribe(orgId, setCategories),
    ]
    return () => unsubs.forEach(u => u())
  }, [open, orgId])

  const reset = () => {
    setStep('type'); setSelectedProject(''); setSelectedTemplate('')
    setSelectedItem(''); setRunName('')
  }
  const handleClose = () => { reset(); onClose() }

  const catName = (id: string) => categories.find(c => c.id === id)?.name ?? ''

  const projectCaseOpts = (projectId: string) =>
    testCases.filter(tc => tc.projectId === projectId).map(tc => {
      const cat = catName(tc.categoryId)
      return { value: tc.id, label: cat ? `[${cat}] ${tc.title}` : tc.title }
    })
  const projectIssueOpts = (projectId: string) =>
    issues.filter(i => i.projectId === projectId).map(i => ({ value: i.id, label: i.title }))
  const projectTaskOpts = (projectId: string) =>
    tasks.filter(t => t.projectId === projectId).map(t => ({ value: t.id, label: t.title }))

  const handleItemSelect = (id: string) => {
    setSelectedItem(id)
    let title = ''
    if (singleKind === 'testCase') title = testCases.find(t => t.id === id)?.title ?? ''
    if (singleKind === 'issue')    title = issues.find(i => i.id === id)?.title ?? ''
    if (singleKind === 'task')     title = tasks.find(t => t.id === id)?.title ?? ''
    if (title) setRunName(title)
  }

  const handleTemplateSelect = (id: string) => {
    setSelectedTemplate(id)
    const tmpl = templates.find(t => t.id === id)
    if (tmpl) setRunName(tmpl.name)
  }

  const itemOpts = singleKind === 'testCase' ? projectCaseOpts(selectedProject)
                 : singleKind === 'issue'    ? projectIssueOpts(selectedProject)
                 :                            projectTaskOpts(selectedProject)

  const canSubmit = runName.trim() && (
    runType === 'template'
      ? !!selectedTemplate
      : !!selectedProject && !!selectedItem
  )

  const handleCreate = async () => {
    if (!currentUser || !orgId || !canSubmit) return
    setLoading(true)
    try {
      const batch = writeBatch(db)
      const runRef = doc(collection(db, 'testRuns'))

      if (runType === 'template') {
        const tmpl = templates.find(t => t.id === selectedTemplate)!
        const items = tmpl.items ?? []

        batch.set(runRef, {
          organizationId: orgId, projectId: tmpl.projectId,
          name: runName.trim(), type: 'template',
          templateId: tmpl.id, templateName: tmpl.name,
          status: 'in_progress', totalCases: items.length,
          passedCount: 0, failedCount: 0, blockedCount: 0, notTestedCount: items.length,
          createdBy: currentUser.uid, createdAt: serverTimestamp(), completedAt: null,
        })

        for (const fi of items) {
          let itemTitle = ''; let itemCategory = ''; let priority = 'medium'
          if (fi.type === 'testCase') {
            const tc = testCases.find(t => t.id === fi.id)
            if (tc) { itemTitle = tc.title; itemCategory = catName(tc.categoryId); priority = tc.priority }
          } else if (fi.type === 'issue') {
            const is = issues.find(i => i.id === fi.id)
            if (is) { itemTitle = is.title; priority = is.severity }
          } else {
            const ta = tasks.find(t => t.id === fi.id)
            if (ta) { itemTitle = ta.title; priority = ta.priority }
          }
          const execRef = doc(collection(db, 'testExecutions'))
          batch.set(execRef, {
            organizationId: orgId, projectId: tmpl.projectId,
            runId: runRef.id, itemType: fi.type, itemId: fi.id,
            itemTitle, itemCategory, priority,
            status: 'pending', remarks: '', evidenceUrls: [],
            executedBy: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
          })
        }
      } else {
        // Single item
        let itemTitle = ''; let itemCategory = ''; let priority = 'medium'
        if (singleKind === 'testCase') {
          const tc = testCases.find(t => t.id === selectedItem)!
          itemTitle = tc.title; itemCategory = catName(tc.categoryId); priority = tc.priority
        } else if (singleKind === 'issue') {
          const is = issues.find(i => i.id === selectedItem)!
          itemTitle = is.title; priority = is.severity
        } else {
          const ta = tasks.find(t => t.id === selectedItem)!
          itemTitle = ta.title; priority = ta.priority
        }

        batch.set(runRef, {
          organizationId: orgId, projectId: selectedProject,
          name: runName.trim(), type: 'single',
          templateId: null, templateName: null,
          status: 'in_progress', totalCases: 1,
          passedCount: 0, failedCount: 0, blockedCount: 0, notTestedCount: 1,
          createdBy: currentUser.uid, createdAt: serverTimestamp(), completedAt: null,
        })

        const execRef = doc(collection(db, 'testExecutions'))
        batch.set(execRef, {
          organizationId: orgId, projectId: selectedProject,
          runId: runRef.id, itemType: singleKind, itemId: selectedItem,
          itemTitle, itemCategory, priority,
          status: 'pending', remarks: '', evidenceUrls: [],
          executedBy: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        })
      }

      await batch.commit()
      toast.success('Execution run started!')
      handleClose()
      onCreated(runRef.id)
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to create run')
    } finally {
      setLoading(false)
    }
  }

  const templateItemSummary = (tmpl: TestTemplate) => {
    const items = tmpl.items ?? []
    const tc = items.filter(i => i.type === 'testCase').length
    const is = items.filter(i => i.type === 'issue').length
    const ta = items.filter(i => i.type === 'task').length
    const parts: string[] = []
    if (tc) parts.push(`${tc} test case${tc !== 1 ? 's' : ''}`)
    if (is) parts.push(`${is} issue${is !== 1 ? 's' : ''}`)
    if (ta) parts.push(`${ta} task${ta !== 1 ? 's' : ''}`)
    return parts.join(', ') || 'empty'
  }

  const projectOpts = projects.map(p => ({ value: p.id, label: p.name }))
  const templateOpts = templates.map(t => ({ value: t.id, label: t.name }))

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={step === 'type' ? 'New Execution Run'
           : step === 'singleKind' ? 'Single Item Run'
           : runType === 'template' ? 'Execute Template' : `Execute ${SINGLE_KINDS.find(k => k.type === singleKind)?.label}`}
      size="md"
    >
      {step === 'type' && (
        <div className="space-y-3">
          <button type="button"
            onClick={() => { setRunType('single'); setStep('singleKind') }}
            className="w-full flex items-start gap-4 p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all text-left">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
              <TestTube2 size={20} className="text-slate-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">Single Item</p>
              <p className="text-xs text-slate-400 mt-0.5">Execute one test case, issue, or task</p>
            </div>
          </button>
          <button type="button"
            onClick={() => { setRunType('template'); setStep('config') }}
            className="w-full flex items-start gap-4 p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all text-left">
            <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center flex-shrink-0">
              <LayoutTemplate size={20} className="text-primary-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">From Template</p>
              <p className="text-xs text-slate-400 mt-0.5">Execute all items in a template as a batch run</p>
            </div>
          </button>
        </div>
      )}
      {step === 'singleKind' && (
        <div className="space-y-3">
          {SINGLE_KINDS.map(k => (
            <button key={k.type} type="button"
              onClick={() => { setSingleKind(k.type); setStep('config') }}
              className="w-full flex items-start gap-4 p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all text-left">
              <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                {k.icon}
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{k.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{k.desc}</p>
              </div>
            </button>
          ))}
          <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setStep('type')} className="btn btn-secondary text-sm">← Back</button>
          </div>
        </div>
      )}
      {step === 'config' && (
        <div className="space-y-4">
          {runType === 'template' ? (
            <div>
              <label className="label">Template *</label>
              <Select value={selectedTemplate} onChange={handleTemplateSelect} options={templateOpts} placeholder="Select template…" />
              {selectedTemplate && (
                <p className="mt-1.5 text-xs text-slate-400">
                  {templateItemSummary(templates.find(t => t.id === selectedTemplate)!)}
                </p>
              )}
            </div>
          ) : (
            <>
              <div>
                <label className="label">Project *</label>
                <Select value={selectedProject} onChange={v => { setSelectedProject(v); setSelectedItem('') }}
                  options={projectOpts} placeholder="Select project…" />
              </div>
              {selectedProject && (
                <div>
                  <label className="label">{SINGLE_KINDS.find(k => k.type === singleKind)?.label} *</label>
                  <Select value={selectedItem} onChange={handleItemSelect} options={itemOpts}
                    placeholder={`Select ${SINGLE_KINDS.find(k => k.type === singleKind)?.label.toLowerCase()}…`} />
                </div>
              )}
            </>
          )}

          <div>
            <label className="label">Run Name *</label>
            <input className="input" value={runName} onChange={e => setRunName(e.target.value)}
              placeholder="e.g. Sprint 12 — Autocharge Run" />
          </div>

          <div className="flex justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setStep(runType === 'template' ? 'type' : 'singleKind')} className="btn btn-secondary">← Back</button>
            <button type="button" onClick={handleCreate} disabled={loading || !canSubmit} className="btn btn-primary">
              {loading ? 'Creating…' : 'Start Run'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
