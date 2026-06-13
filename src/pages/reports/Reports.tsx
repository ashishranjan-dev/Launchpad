import { useState, useEffect } from 'react'
import { ProjectService, TestCaseService, IssueService, TaskService, ExecutionService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { PageSpinner } from '@/components/ui/Spinner'
import { getReleaseReadiness, getProjectStatus } from '@/utils/helpers'
import { Badge } from '@/components/ui/Badge'
import type { Project, TestCase, TestExecution, Issue, Task } from '@/types'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from 'recharts'
import { Rocket, ClipboardList } from 'lucide-react'

const EXEC_STATUS_COLORS: Record<string, string> = {
  passed:  '#22c55e',
  failed:  '#ef4444',
  pending: '#f59e0b',
  blocked: '#f97316',
  skipped: '#94a3b8',
}

const TASK_STATUS_COLORS: Record<string, string> = {
  todo:        '#94a3b8',
  in_progress: '#3b82f6',
  done:        '#22c55e',
  blocked:     '#ef4444',
}

export default function Reports() {
  const { currentOrg } = useOrganization()
  const [projects, setProjects] = useState<Project[]>([])
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [issues, setIssues] = useState<Issue[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedProject, setSelectedProject] = useState('all')

  useEffect(() => {
    if (!currentOrg) return
    const id = currentOrg.id
    const u1 = ProjectService.subscribe(id, items => { setProjects(items); setLoading(false) })
    const u2 = TestCaseService.subscribe(id, setTestCases)
    const u3 = ExecutionService.subscribeExecutions(id, setExecutions)
    const u4 = IssueService.subscribe(id, setIssues)
    const u5 = TaskService.subscribe(id, setTasks)
    return () => { u1(); u2(); u3(); u4(); u5() }
  }, [currentOrg])

  if (loading) return <PageSpinner />

  const fExecs  = selectedProject === 'all' ? executions : executions.filter(e => e.projectId === selectedProject)
  const fIssues = selectedProject === 'all' ? issues     : issues.filter(i => i.projectId === selectedProject)
  const fTasks  = selectedProject === 'all' ? tasks      : tasks.filter(t => t.projectId === selectedProject)

  const passed  = fExecs.filter(e => e.status === 'passed').length
  const failed  = fExecs.filter(e => e.status === 'failed').length
  const total   = fExecs.length
  const readiness = getReleaseReadiness(passed, total)

  const projectBarData = projects.map(p => ({
    name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
    Passed:  executions.filter(e => e.projectId === p.id && e.status === 'passed').length,
    Failed:  executions.filter(e => e.projectId === p.id && e.status === 'failed').length,
    Pending: executions.filter(e => e.projectId === p.id && e.status === 'pending').length,
  }))

  const execStatusData = (['passed','failed','pending','blocked','skipped'] as const).map(s => ({
    name: s.charAt(0).toUpperCase() + s.slice(1),
    value: fExecs.filter(e => e.status === s).length,
    color: EXEC_STATUS_COLORS[s],
  })).filter(d => d.value > 0)

  const taskStatusData = (['todo','in_progress','done','blocked'] as const).map(s => ({
    name: s === 'in_progress' ? 'In Progress' : s === 'todo' ? 'To Do' : s.charAt(0).toUpperCase() + s.slice(1),
    value: fTasks.filter(t => t.status === s).length,
    color: TASK_STATUS_COLORS[s],
  })).filter(d => d.value > 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Filters */}
      <div className="flex gap-3">
        <select className="input w-auto" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          <option value="all">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* Release Readiness */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-4">
          <Rocket size={24} className="text-primary-500" />
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Release Readiness</h3>
            <p className="text-sm text-slate-500">Based on {total} test executions</p>
          </div>
          <div className="ml-auto text-right">
            <p className={`text-4xl font-bold ${readiness.color}`}>{readiness.percent}%</p>
            <p className={`text-sm font-medium ${readiness.color}`}>{readiness.label}</p>
          </div>
        </div>
        <div className="bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden">
          <div
            className={`h-4 rounded-full transition-all duration-500 ${readiness.percent >= 80 ? 'bg-green-500' : readiness.percent >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
            style={{ width: `${readiness.percent}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-slate-400">
          <span>{passed} passed</span>
          <span>{failed} failed</span>
          <span>{total - passed - failed} other</span>
        </div>
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-base font-semibold mb-4">Pass/Fail by Project</h3>
          {projectBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={projectBarData} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
                <Legend iconType="circle" iconSize={10} />
                <Bar dataKey="Passed"  fill="#22c55e" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Failed"  fill="#ef4444" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Pending" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No data</div>}
        </div>

        <div className="card p-5">
          <h3 className="text-base font-semibold mb-4">Execution Status Breakdown</h3>
          {execStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={execStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                  {execStatusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No executions yet</div>}
        </div>
      </div>

      {/* Charts row 2 — Task breakdown */}
      {taskStatusData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList size={16} className="text-amber-500" />
              <h3 className="text-base font-semibold">Task Status Breakdown</h3>
              <span className="text-xs text-slate-400 ml-auto">{fTasks.length} total</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={taskStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={78} paddingAngle={3} dataKey="value">
                  {taskStatusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Project Summary Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-base font-semibold">Project Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="table-th">Project</th>
                <th className="table-th">Status</th>
                <th className="table-th text-center">Test Cases</th>
                <th className="table-th text-center">Passed</th>
                <th className="table-th text-center">Failed</th>
                <th className="table-th text-center">Issues</th>
                <th className="table-th text-center">Tasks</th>
                <th className="table-th text-center">Pass Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {projects.map(p => {
                const pTCs    = testCases.filter(tc => tc.projectId === p.id)
                const pExecs  = executions.filter(e => e.projectId === p.id)
                const pIssues = issues.filter(i => i.projectId === p.id && i.status === 'open')
                const pTasks  = tasks.filter(t => t.projectId === p.id && (t.status === 'todo' || t.status === 'in_progress'))
                const pPassed = pExecs.filter(e => e.status === 'passed').length
                const pFailed = pExecs.filter(e => e.status === 'failed').length
                const r  = getReleaseReadiness(pPassed, pExecs.length)
                const st = getProjectStatus(p.status)
                return (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="table-td font-medium text-slate-900 dark:text-slate-100">{p.name}</td>
                    <td className="table-td"><Badge label={st.label} color={st.color} /></td>
                    <td className="table-td text-center">{pTCs.length}</td>
                    <td className="table-td text-center text-emerald-600 dark:text-emerald-400 font-medium">{pPassed}</td>
                    <td className="table-td text-center text-red-600 dark:text-red-400 font-medium">{pFailed}</td>
                    <td className="table-td text-center text-orange-600 dark:text-orange-400 font-medium">{pIssues.length}</td>
                    <td className="table-td text-center text-amber-600 dark:text-amber-400 font-medium">{pTasks.length}</td>
                    <td className="table-td text-center">
                      <span className={`font-semibold ${r.color}`}>{r.percent}%</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
