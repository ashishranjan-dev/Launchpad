import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ExecutionService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { formatDate } from '@/utils/helpers'
import {
  ArrowLeft, CheckCircle2, XCircle, MinusCircle,
  Clock, SkipForward, LayoutTemplate, TestTube2,
  CheckCheck, Save, Bug, ClipboardList, MessageSquare, X, RotateCcw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { TestExecution, TestRun, ExecutionStatus, ItemType } from '@/types'

const STATUS_OPTIONS: { value: ExecutionStatus; label: string }[] = [
  { value: 'pending',  label: 'Pending'  },
  { value: 'passed',   label: 'Passed'   },
  { value: 'failed',   label: 'Failed'   },
  { value: 'blocked',  label: 'Blocked'  },
  { value: 'skipped',  label: 'Skipped'  },
]

const STATUS_STYLES: Record<ExecutionStatus, string> = {
  pending:  'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  passed:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  failed:   'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  blocked:  'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  skipped:  'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
}

const STATUS_ICON: Record<ExecutionStatus, React.ReactNode> = {
  pending:  <Clock size={14} />,
  passed:   <CheckCircle2 size={14} />,
  failed:   <XCircle size={14} />,
  blocked:  <MinusCircle size={14} />,
  skipped:  <SkipForward size={14} />,
}

function ItemTypeIcon({ type, size = 13 }: { type: ItemType; size?: number }) {
  if (type === 'testCase') return <TestTube2 size={size} className="text-primary-500 flex-shrink-0" />
  if (type === 'issue')    return <Bug size={size} className="text-rose-500 flex-shrink-0" />
  return <ClipboardList size={size} className="text-amber-500 flex-shrink-0" />
}

const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  testCase: 'Test Case', issue: 'Issue', task: 'Task',
}

function NotesRow({
  exec, colSpan, disabled, onSave,
}: {
  exec: TestExecution
  colSpan: number
  disabled: boolean
  onSave: (id: string, text: string) => Promise<void>
}) {
  const [text, setText] = useState(exec.remarks ?? '')
  const [saving, setSaving] = useState(false)
  const taRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    taRef.current?.focus()
    // auto-size
    if (taRef.current) {
      taRef.current.style.height = 'auto'
      taRef.current.style.height = taRef.current.scrollHeight + 'px'
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    await onSave(exec.id, text)
    setSaving(false)
  }

  return (
    <tr className="bg-slate-50/80 dark:bg-slate-800/40">
      <td colSpan={colSpan} className="px-4 pb-3 pt-2">
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <MessageSquare size={11} /> Notes for: <span className="text-slate-600 dark:text-slate-300 normal-case font-medium">{exec.itemTitle}</span>
          </p>
          <textarea
            ref={taRef}
            value={text}
            onChange={e => {
              setText(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
            disabled={disabled}
            placeholder="Write notes, observations, steps to reproduce, or anything relevant…"
            rows={3}
            className="input text-sm resize-none w-full min-h-[72px] disabled:opacity-60"
          />
          {!disabled && (
            <div className="flex items-center gap-2 justify-end">
              <span className="text-xs text-slate-400 mr-auto">{text.length} chars</span>
              <button type="button" onClick={handleSave} disabled={saving || text === (exec.remarks ?? '')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary-500 hover:bg-primary-600 text-white transition-colors disabled:opacity-50">
                {saving ? <span className="animate-pulse">Saving…</span> : <><Save size={11} /> Save notes</>}
              </button>
            </div>
          )}
        </div>
      </td>
    </tr>
  )
}

export default function ExecutionRun() {
  const { runId } = useParams<{ runId: string }>()
  const navigate = useNavigate()
  const { currentOrg } = useOrganization()
  const { currentUser } = useAuth()

  const [run, setRun] = useState<TestRun | null>(null)
  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [expandedNotes, setExpandedNotes] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [markingDone, setMarkingDone] = useState(false)

  useEffect(() => {
    if (!runId) return
    ExecutionService.getRun(runId).then(r => { if (r) setRun(r) })
    return ExecutionService.subscribeExecutionsByRun(runId, setExecutions)
  }, [runId])

  useEffect(() => {
    if (!run || executions.length === 0) return
    const passed    = executions.filter(e => e.status === 'passed').length
    const failed    = executions.filter(e => e.status === 'failed').length
    const blocked   = executions.filter(e => e.status === 'blocked').length
    const notTested = executions.filter(e => e.status === 'pending').length
    ExecutionService.updateRun(run.id, { passedCount: passed, failedCount: failed, blockedCount: blocked, notTestedCount: notTested }).catch(() => {})
  }, [executions])

  const updateStatus = async (exec: TestExecution, status: ExecutionStatus) => {
    setSavingId(exec.id)
    try {
      await ExecutionService.updateExecution(exec.id, {
        status, executedBy: currentUser?.uid ?? null,
      })
    } catch { toast.error('Failed to update status') }
    finally { setSavingId(null) }
  }

  const saveRemarks = async (id: string, remarks: string) => {
    setSavingId(id)
    try {
      await ExecutionService.updateExecution(id, {
        remarks, executedBy: currentUser?.uid ?? null,
      })
      setExpandedNotes(null)
      toast.success('Notes saved')
    } catch { toast.error('Failed to save notes') }
    finally { setSavingId(null) }
  }

  const markRunDone = async () => {
    if (!run) return
    setMarkingDone(true)
    try {
      await ExecutionService.updateRun(run.id, { status: 'completed' })
      setRun(r => r ? { ...r, status: 'completed' } : r)
      toast.success('Run marked as completed')
    } catch { toast.error('Failed to update run') }
    finally { setMarkingDone(false) }
  }

  const reopenRun = async () => {
    if (!run) return
    setMarkingDone(true)
    try {
      await ExecutionService.updateRun(run.id, { status: 'in_progress', completedAt: null })
      setRun(r => r ? { ...r, status: 'in_progress' } : r)
      toast.success('Run reopened')
    } catch { toast.error('Failed to reopen run') }
    finally { setMarkingDone(false) }
  }

  if (!run) return (
    <div className="flex items-center justify-center h-40 text-slate-400 text-sm">Loading…</div>
  )

  const total    = run.totalCases
  const passed   = executions.filter(e => e.status === 'passed').length
  const failed   = executions.filter(e => e.status === 'failed').length
  const blocked  = executions.filter(e => e.status === 'blocked').length
  const pending  = executions.filter(e => e.status === 'pending').length
  const progress = total > 0 ? Math.round(((total - pending) / total) * 100) : 0
  const COL_SPAN = 7

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button onClick={() => navigate('/executions')} className="btn btn-ghost py-1.5 px-2 mt-0.5">
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">{run.name}</h1>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold ${
                run.status === 'completed'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
              }`}>{run.status === 'completed' ? 'Completed' : 'In Progress'}</span>
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
              {run.type === 'template'
                ? <span className="flex items-center gap-1"><LayoutTemplate size={11} />{run.templateName}</span>
                : <span className="flex items-center gap-1"><TestTube2 size={11} />Single item</span>
              }
              <span>{formatDate(run.createdAt)}</span>
            </div>
          </div>
        </div>
        {run.status === 'in_progress' ? (
          <button onClick={markRunDone} disabled={markingDone} className="btn btn-primary flex-shrink-0">
            <CheckCheck size={15} />{markingDone ? 'Saving…' : 'Mark Complete'}
          </button>
        ) : (
          <button onClick={reopenRun} disabled={markingDone} className="btn btn-ghost flex-shrink-0 border border-slate-200 dark:border-slate-700">
            <RotateCcw size={15} />{markingDone ? 'Reopening…' : 'Reopen Run'}
          </button>
        )}
      </div>

      {/* Stats bar */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold">{progress}% complete</span>
          <span>{total - pending} / {total} tested</span>
        </div>
        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-primary-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex gap-4 flex-wrap text-xs">
          <Stat label="Passed"  value={passed}  color="text-emerald-600 dark:text-emerald-400" />
          <Stat label="Failed"  value={failed}  color="text-red-600 dark:text-red-400" />
          <Stat label="Blocked" value={blocked} color="text-orange-500 dark:text-orange-400" />
          <Stat label="Pending" value={pending} color="text-slate-400" />
        </div>
      </div>

      {/* Execution table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="table-th w-8">#</th>
                <th className="table-th w-20">Type</th>
                <th className="table-th">Item</th>
                <th className="table-th w-28">Category</th>
                <th className="table-th w-20">Priority</th>
                <th className="table-th w-40">Status</th>
                <th className="table-th w-44">Notes</th>
              </tr>
            </thead>
            <tbody>
              {executions.map((exec, i) => {
                const isExpanded = expandedNotes === exec.id
                const isSaving   = savingId === exec.id
                const hasNote    = !!(exec.remarks && exec.remarks.trim())

                return (
                  <>
                    <tr key={exec.id} className={`border-b border-slate-50 dark:border-slate-800/60 transition-colors ${
                      isExpanded ? 'bg-slate-50/60 dark:bg-slate-800/30' : 'hover:bg-slate-50/40 dark:hover:bg-slate-800/20'
                    }`}>
                      <td className="table-td text-slate-300 dark:text-slate-600 text-xs text-right">{i + 1}</td>

                      <td className="table-td">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          exec.itemType === 'testCase' ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                          : exec.itemType === 'issue'  ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                          :                              'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}>
                          <ItemTypeIcon type={exec.itemType} size={9} />
                          {ITEM_TYPE_LABEL[exec.itemType]}
                        </span>
                      </td>

                      <td className="table-td font-medium text-slate-800 dark:text-slate-200 max-w-[200px]">
                        <span className="line-clamp-2 text-sm">{exec.itemTitle}</span>
                      </td>

                      <td className="table-td text-xs text-slate-400">{exec.itemCategory || '—'}</td>

                      <td className="table-td"><PriorityBadge priority={exec.priority} /></td>

                      <td className="table-td">
                        <div className="relative">
                          <select
                            value={exec.status}
                            onChange={e => updateStatus(exec, e.target.value as ExecutionStatus)}
                            disabled={isSaving || run.status === 'completed'}
                            className={`appearance-none w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-semibold border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/50 disabled:opacity-60 disabled:cursor-default ${STATUS_STYLES[exec.status]}`}
                          >
                            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                            {STATUS_ICON[exec.status]}
                          </span>
                        </div>
                      </td>

                      {/* Notes cell — click to toggle expanded row */}
                      <td className="table-td">
                        <button
                          type="button"
                          onClick={() => setExpandedNotes(isExpanded ? null : exec.id)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left ${
                            isExpanded
                              ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                              : hasNote
                                ? 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                : 'text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700/50 hover:text-slate-500 dark:hover:text-slate-400'
                          }`}
                        >
                          {isExpanded
                            ? <X size={11} className="flex-shrink-0" />
                            : <MessageSquare size={11} className="flex-shrink-0" />
                          }
                          <span className="truncate">
                            {isExpanded ? 'Close' : hasNote ? exec.remarks : 'Add note…'}
                          </span>
                        </button>
                      </td>
                    </tr>

                    {/* Expanded notes sub-row */}
                    {isExpanded && (
                      <NotesRow
                        key={`notes-${exec.id}`}
                        exec={exec}
                        colSpan={COL_SPAN}
                        disabled={run.status === 'completed'}
                        onSave={saveRemarks}
                      />
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`font-bold text-sm ${color}`}>{value}</span>
      <span className="text-slate-400">{label}</span>
    </span>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    critical: { label: 'Critical', cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
    high:     { label: 'High',     cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
    medium:   { label: 'Medium',   cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' },
    low:      { label: 'Low',      cls: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400' },
  }
  const s = map[priority] ?? map.medium
  return <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${s.cls}`}>{s.label}</span>
}
