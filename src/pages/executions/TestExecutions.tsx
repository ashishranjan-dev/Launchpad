import { useState, useEffect, useMemo } from 'react'
import { ExecutionService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { NewExecutionModal } from '@/components/shared/NewExecutionModal'
import { formatDate } from '@/utils/helpers'
import {
  Plus, LayoutTemplate, TestTube2, CheckCircle2,
  XCircle, Clock, Trash2, ChevronRight, Search, X,
  CalendarDays, SlidersHorizontal,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { TestRun } from '@/types'

type DateFilter = 'all' | 'today' | 'week' | 'month' | 'custom'
type StatusFilter = 'all' | 'in_progress' | 'completed'
type TypeFilter = 'all' | 'template' | 'single'

function startOf(unit: 'day' | 'week' | 'month'): Date {
  const d = new Date()
  if (unit === 'day') { d.setHours(0, 0, 0, 0); return d }
  if (unit === 'week') { d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0); return d }
  d.setDate(1); d.setHours(0, 0, 0, 0); return d
}

export default function TestExecutions() {
  const { currentOrg, canEdit, canAdmin } = useOrganization()
  const navigate = useNavigate()

  const [runs, setRuns] = useState<TestRun[]>([])
  const [newOpen, setNewOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TestRun | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const orgId = currentOrg?.id

  useEffect(() => {
    if (!orgId) return
    return ExecutionService.subscribeRuns(orgId, items =>
      setRuns(items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)))
    )
  }, [orgId])

  const filtered = useMemo(() => {
    return runs.filter(run => {
      // Search
      if (search && !run.name.toLowerCase().includes(search.toLowerCase())) return false

      // Status
      if (statusFilter !== 'all' && run.status !== statusFilter) return false

      // Type
      if (typeFilter !== 'all' && run.type !== typeFilter) return false

      // Date
      if (dateFilter !== 'all') {
        const ts = run.createdAt?.seconds ? run.createdAt.seconds * 1000 : null
        if (!ts) return false
        const runDate = new Date(ts)
        if (dateFilter === 'today' && runDate < startOf('day')) return false
        if (dateFilter === 'week' && runDate < startOf('week')) return false
        if (dateFilter === 'month' && runDate < startOf('month')) return false
        if (dateFilter === 'custom') {
          if (customFrom && runDate < new Date(customFrom)) return false
          if (customTo) {
            const to = new Date(customTo); to.setHours(23, 59, 59, 999)
            if (runDate > to) return false
          }
        }
      }

      return true
    })
  }, [runs, search, statusFilter, typeFilter, dateFilter, customFrom, customTo])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await ExecutionService.deleteRun(deleteTarget.id)
      toast.success('Run deleted')
      setDeleteTarget(null)
    } catch {
      toast.error('Failed to delete')
    } finally {
      setDeleting(false)
    }
  }

  const passRate = (run: TestRun) =>
    run.totalCases > 0 ? Math.round((run.passedCount / run.totalCases) * 100) : 0

  const activeFilterCount = [
    statusFilter !== 'all', typeFilter !== 'all', dateFilter !== 'all',
  ].filter(Boolean).length

  const clearAll = () => {
    setSearch(''); setStatusFilter('all'); setTypeFilter('all')
    setDateFilter('all'); setCustomFrom(''); setCustomTo('')
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            className="input pl-8 pr-8 py-2 text-sm w-full"
            placeholder="Search runs…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={13} />
            </button>
          )}
        </div>

        {/* Status pills */}
        <div className="flex gap-1">
          {(['all', 'in_progress', 'completed'] as StatusFilter[]).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === s
                  ? s === 'all'
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : s === 'completed'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-blue-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {s === 'all' ? 'All' : s === 'in_progress' ? 'In Progress' : 'Completed'}
            </button>
          ))}
        </div>

        {/* Type */}
        <div className="flex gap-1">
          {(['all', 'template', 'single'] as TypeFilter[]).map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                typeFilter === t
                  ? 'bg-primary-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t === 'template' && <LayoutTemplate size={11} />}
              {t === 'single' && <TestTube2 size={11} />}
              {t === 'all' ? 'All Types' : t === 'template' ? 'Template' : 'Single'}
            </button>
          ))}
        </div>

        {/* Date filter */}
        <div className="flex items-center gap-1">
          <CalendarDays size={14} className="text-slate-400 flex-shrink-0" />
          {(['all', 'today', 'week', 'month', 'custom'] as DateFilter[]).map(d => (
            <button
              key={d}
              onClick={() => setDateFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                dateFilter === d
                  ? 'bg-violet-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {d === 'all' ? 'Any date' : d === 'today' ? 'Today' : d === 'week' ? 'This week' : d === 'month' ? 'This month' : 'Custom'}
            </button>
          ))}
        </div>

        {/* Clear */}
        {(activeFilterCount > 0 || search) && (
          <button onClick={clearAll} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors">
            <X size={12} /> Clear
          </button>
        )}

        <div className="ml-auto">
          {canEdit && (
            <button onClick={() => setNewOpen(true)} className="btn btn-primary">
              <Plus size={16} /> New Execution Run
            </button>
          )}
        </div>
      </div>
      {dateFilter === 'custom' && (
        <div className="flex items-center gap-3 p-3 bg-violet-50 dark:bg-violet-900/15 rounded-xl border border-violet-100 dark:border-violet-800/40">
          <CalendarDays size={14} className="text-violet-500 flex-shrink-0" />
          <span className="text-xs font-medium text-violet-600 dark:text-violet-400">From</span>
          <input
            type="date"
            value={customFrom}
            onChange={e => setCustomFrom(e.target.value)}
            className="input py-1.5 text-xs w-36"
          />
          <span className="text-xs font-medium text-violet-600 dark:text-violet-400">To</span>
          <input
            type="date"
            value={customTo}
            onChange={e => setCustomTo(e.target.value)}
            className="input py-1.5 text-xs w-36"
          />
        </div>
      )}
      {runs.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <SlidersHorizontal size={12} />
          <span>
            {filtered.length === runs.length
              ? `${runs.length} run${runs.length !== 1 ? 's' : ''}`
              : `${filtered.length} of ${runs.length} runs`}
          </span>
        </div>
      )}
      {runs.length === 0 ? (
        <div className="card p-12 flex flex-col items-center gap-3 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
            <TestTube2 size={28} className="text-primary-500" />
          </div>
          <p className="font-semibold text-slate-700 dark:text-slate-300">No execution runs yet</p>
          <p className="text-sm text-slate-400 max-w-xs">Start a run to execute a single test case or a full template.</p>
          {canEdit && (
            <button onClick={() => setNewOpen(true)} className="btn btn-primary mt-1">
              <Plus size={15} /> New Execution Run
            </button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 flex flex-col items-center gap-2 text-center">
          <Search size={22} className="text-slate-300" />
          <p className="font-semibold text-slate-500 dark:text-slate-400">No runs match your filters</p>
          <button onClick={clearAll} className="text-xs text-primary-500 hover:underline mt-1">Clear filters</button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="table-th">Run</th>
                <th className="table-th w-24">Type</th>
                <th className="table-th w-48">Progress</th>
                <th className="table-th w-28">Results</th>
                <th className="table-th w-28">Status</th>
                <th className="table-th w-28">Created</th>
                <th className="table-th w-16" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(run => {
                const rate = passRate(run)
                const done = run.totalCases - run.notTestedCount
                return (
                  <tr
                    key={run.id}
                    onClick={() => navigate(`/executions/${run.id}`)}
                    className="border-b last:border-b-0 border-slate-50 dark:border-slate-800/60 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 cursor-pointer transition-colors"
                  >
                    <td className="table-td">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          run.type === 'template' ? 'bg-primary-50 dark:bg-primary-900/20' : 'bg-slate-100 dark:bg-slate-800'
                        }`}>
                          {run.type === 'template'
                            ? <LayoutTemplate size={13} className="text-primary-500" />
                            : <TestTube2 size={13} className="text-slate-500" />
                          }
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{run.name}</p>
                          {run.templateName && <p className="text-xs text-slate-400">{run.templateName}</p>}
                        </div>
                      </div>
                    </td>

                    <td className="table-td">
                      <Badge
                        label={run.type === 'template' ? 'Template' : 'Single'}
                        color={run.type === 'template'
                          ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }
                        size="sm"
                      />
                    </td>

                    <td className="table-td">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>{done}/{run.totalCases}</span>
                          <span>{rate}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden w-full">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${rate}%`, background: rate === 100 ? '#10b981' : '#3b82f6' }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="table-td">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={11} />{run.passedCount}
                        </span>
                        <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                          <XCircle size={11} />{run.failedCount}
                        </span>
                        <span className="flex items-center gap-1 text-slate-400">
                          <Clock size={11} />{run.notTestedCount}
                        </span>
                      </div>
                    </td>

                    <td className="table-td">
                      <Badge
                        label={run.status === 'completed' ? 'Completed' : 'In Progress'}
                        color={run.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        }
                        size="sm"
                      />
                    </td>

                    <td className="table-td text-xs text-slate-400">{formatDate(run.createdAt)}</td>

                    <td className="table-td">
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        {canAdmin && (
                          <button
                            onClick={() => setDeleteTarget(run)}
                            className="btn btn-ghost py-1 px-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600" />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <NewExecutionModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreated={runId => navigate(`/executions/${runId}`)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Run"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  )
}
