import { useEffect, useState, useMemo } from 'react'
import { ProjectService, IssueService, TaskService, ExecutionService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { useAuth } from '@/contexts/AuthContext'
import { StatCard } from '@/components/ui/StatCard'
import { PageSpinner } from '@/components/ui/Spinner'
import { getReleaseReadiness, getProjectStatus, formatDate } from '@/utils/helpers'
import {
  FolderKanban, TestTube2, CheckCircle2, XCircle, Clock,
  Bug, Rocket, TrendingUp, ArrowRight, Zap, ClipboardList,
  Play, Plus, AlertTriangle, ShieldAlert, Activity,
  LayoutTemplate, CheckCheck, CircleDot,
} from 'lucide-react'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts'
import type { Project, TestExecution, Issue, Task, TestRun } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { useNavigate } from 'react-router-dom'

const EXEC_COLORS: Record<string, string> = {
  passed: '#10b981', failed: '#ef4444', pending: '#f59e0b',
  blocked: '#f97316', skipped: '#94a3b8',
}
const SEVERITY_STYLE: Record<string, { dot: string; label: string }> = {
  critical: { dot: 'bg-red-500',    label: 'text-red-600 dark:text-red-400'       },
  high:     { dot: 'bg-orange-500', label: 'text-orange-600 dark:text-orange-400' },
  medium:   { dot: 'bg-yellow-500', label: 'text-yellow-600 dark:text-yellow-400' },
  low:      { dot: 'bg-slate-400',  label: 'text-slate-500'                       },
}

function ReadinessRing({ percent }: { percent: number }) {
  const r = 44, circ = 2 * Math.PI * r
  const offset = circ - (percent / 100) * circ
  const color = percent >= 80 ? '#10b981' : percent >= 60 ? '#f59e0b' : '#ef4444'
  return (
    <svg width="110" height="110" viewBox="0 0 110 110">
      <circle cx="55" cy="55" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-800" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset} transform="rotate(-90 55 55)"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      <text x="55" y="51" textAnchor="middle" dominantBaseline="middle" fontSize="17" fontWeight="800" fill={color}>{percent}%</text>
      <text x="55" y="67" textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="#94a3b8">PASS RATE</text>
    </svg>
  )
}

export default function Dashboard() {
  const { currentOrg } = useOrganization()
  const { userProfile } = useAuth()
  const navigate = useNavigate()

  const [loading,    setLoading]    = useState(true)
  const [projects,   setProjects]   = useState<Project[]>([])
  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [issues,     setIssues]     = useState<Issue[]>([])
  const [tasks,      setTasks]      = useState<Task[]>([])
  const [runs,       setRuns]       = useState<TestRun[]>([])

  useEffect(() => {
    if (!currentOrg) return
    setLoading(true)
    const id = currentOrg.id
    const u1 = ProjectService.subscribe(id, setProjects)
    const u2 = ExecutionService.subscribeExecutions(id, items => { setExecutions(items); setLoading(false) })
    const u3 = IssueService.subscribe(id, setIssues)
    const u4 = TaskService.subscribe(id, setTasks)
    const u5 = ExecutionService.subscribeRuns(id, setRuns)
    return () => { u1(); u2(); u3(); u4(); u5() }
  }, [currentOrg])

  const passed         = executions.filter(e => e.status === 'passed').length
  const failed         = executions.filter(e => e.status === 'failed').length
  const pending        = executions.filter(e => e.status === 'pending').length
  const blocked        = executions.filter(e => e.status === 'blocked').length
  const openIssues     = issues.filter(i => i.status === 'open')
  const openTasks      = tasks.filter(t => t.status === 'todo' || t.status === 'in_progress')
  const criticalIssues = openIssues.filter(i => i.severity === 'critical')
  const blockedTasks   = tasks.filter(t => t.status === 'blocked')
  const total          = executions.length
  const activeProjects = projects.filter(p => ['planning', 'testing', 'review'].includes(p.status))
  const inProgressRuns = runs.filter(r => r.status === 'in_progress')
  const readiness      = getReleaseReadiness(passed, total)

  const recentRuns = useMemo(() =>
    [...runs].sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)).slice(0, 5),
  [runs])

  const recentOpenIssues = useMemo(() =>
    [...openIssues].sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)).slice(0, 6),
  [openIssues])

  const pieData = [
    { name: 'Passed',  value: passed  },
    { name: 'Failed',  value: failed  },
    { name: 'Pending', value: pending },
    { name: 'Blocked', value: blocked },
  ].filter(d => d.value > 0)

  const projectBarData = projects.slice(0, 6).map(p => ({
    name: p.name.length > 12 ? p.name.slice(0, 12) + '…' : p.name,
    Passed: executions.filter(e => e.projectId === p.id && e.status === 'passed').length,
    Failed: executions.filter(e => e.projectId === p.id && e.status === 'failed').length,
  }))

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const alerts: { icon: React.ReactNode; msg: string; color: string; to: string }[] = []
  if (criticalIssues.length > 0)
    alerts.push({ icon: <ShieldAlert size={14} />, msg: `${criticalIssues.length} critical issue${criticalIssues.length > 1 ? 's' : ''} need attention`, color: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300', to: '/issues' })
  if (inProgressRuns.length > 0)
    alerts.push({ icon: <Play size={14} />, msg: `${inProgressRuns.length} test run${inProgressRuns.length > 1 ? 's' : ''} still in progress`, color: 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300', to: '/executions' })
  if (blockedTasks.length > 0)
    alerts.push({ icon: <AlertTriangle size={14} />, msg: `${blockedTasks.length} task${blockedTasks.length > 1 ? 's' : ''} are blocked`, color: 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-300', to: '/tasks' })
  if (total >= 5 && readiness.percent < 50)
    alerts.push({ icon: <AlertTriangle size={14} />, msg: `Pass rate is critically low at ${readiness.percent}%`, color: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300', to: '/reports' })

  if (!currentOrg) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-16 h-16 rounded-3xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
        <Zap size={28} className="text-primary-500" />
      </div>
      <p className="text-lg font-bold text-slate-900 dark:text-slate-100">Select a workspace to get started</p>
      <p className="text-sm text-slate-500">Use the workspace switcher in the sidebar</p>
    </div>
  )

  if (loading) return <PageSpinner />

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-xl shadow-blue-500/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 pointer-events-none" />
        <div className="relative flex items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <p className="text-blue-200 text-sm font-medium mb-1">{greeting}, {userProfile?.name?.split(' ')[0]} 👋</p>
            <h2 className="text-2xl font-extrabold mb-1 truncate">{currentOrg.name}</h2>
            <p className="text-blue-200/80 text-sm">
              {activeProjects.length} active project{activeProjects.length !== 1 ? 's' : ''} · {total} test runs · {openIssues.length} open issue{openIssues.length !== 1 ? 's' : ''} · {openTasks.length} open task{openTasks.length !== 1 ? 's' : ''}
            </p>
            <div className="mt-4 max-w-xs">
              <div className="flex justify-between text-xs text-blue-200 mb-1.5">
                <span>Release readiness</span><span className="font-semibold">{readiness.percent}%</span>
              </div>
              <div className="h-2 bg-blue-500/40 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${readiness.percent >= 80 ? 'bg-emerald-400' : readiness.percent >= 60 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${readiness.percent}%` }} />
              </div>
              <p className="text-xs text-blue-200/70 mt-1">{readiness.label}</p>
            </div>
          </div>
          <div className="flex-shrink-0 hidden md:block">
            <ReadinessRing percent={readiness.percent} />
          </div>
        </div>
      </div>

      {/* Health Alerts */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {alerts.map((a, i) => (
            <button key={i} onClick={() => navigate(a.to)}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium text-left transition-opacity hover:opacity-80 ${a.color}`}>
              <span className="flex-shrink-0">{a.icon}</span>
              <span className="line-clamp-2 flex-1">{a.msg}</span>
              <ArrowRight size={13} className="flex-shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {([
          { label: 'New Execution', icon: <Play size={15} />,        color: 'from-primary-500 to-primary-600', to: '/executions'  },
          { label: 'Add Test Case', icon: <TestTube2 size={15} />,   color: 'from-purple-500 to-purple-600',   to: '/test-cases'  },
          { label: 'Report Issue',  icon: <Bug size={15} />,         color: 'from-rose-500 to-rose-600',       to: '/issues'      },
          { label: 'Add Task',      icon: <Plus size={15} />,        color: 'from-amber-500 to-amber-600',     to: '/tasks'       },
        ] as const).map(a => (
          <button key={a.label} onClick={() => navigate(a.to)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r ${a.color} text-white text-sm font-semibold shadow-sm hover:brightness-110 transition-all active:scale-95`}>
            {a.icon}{a.label}
          </button>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects"  value={projects.length}         icon={FolderKanban}  iconColor="text-blue-600 dark:text-blue-400"       iconBg="bg-blue-50 dark:bg-blue-900/20"       subtitle={`${activeProjects.length} active`} />
        <StatCard label="Tests Passed"    value={passed}                  icon={CheckCircle2}  iconColor="text-emerald-600 dark:text-emerald-400"  iconBg="bg-emerald-50 dark:bg-emerald-900/20"  />
        <StatCard label="Tests Failed"    value={failed}                  icon={XCircle}       iconColor="text-red-600 dark:text-red-400"          iconBg="bg-red-50 dark:bg-red-900/20"          />
        <StatCard label="Open Issues"     value={openIssues.length}       icon={Bug}           iconColor="text-orange-600 dark:text-orange-400"    iconBg="bg-orange-50 dark:bg-orange-900/20"    subtitle={criticalIssues.length > 0 ? `${criticalIssues.length} critical` : undefined} />
        <StatCard label="Open Tasks"      value={openTasks.length}        icon={ClipboardList} iconColor="text-amber-600 dark:text-amber-400"      iconBg="bg-amber-50 dark:bg-amber-900/20"      subtitle={`${tasks.length} total`} />
        <StatCard label="Pending Tests"   value={pending}                 icon={Clock}         iconColor="text-slate-500 dark:text-slate-400"      iconBg="bg-slate-100 dark:bg-slate-800"        />
        <StatCard label="Active Projects" value={activeProjects.length}   icon={TrendingUp}    iconColor="text-teal-600 dark:text-teal-400"        iconBg="bg-teal-50 dark:bg-teal-900/20"        />
        <StatCard label="Pass Rate"       value={`${readiness.percent}%`} icon={Rocket}        iconColor="text-indigo-600 dark:text-indigo-400"    iconBg="bg-indigo-50 dark:bg-indigo-900/20"    />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Execution Status</h3>
            <button onClick={() => navigate('/executions')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">View all <ArrowRight size={11} /></button>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={76} paddingAngle={4} dataKey="value">
                  {pieData.map(entry => <Cell key={entry.name} fill={EXEC_COLORS[entry.name.toLowerCase()] ?? '#94a3b8'} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#131928', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#f1f5f9', fontSize: '12px' }} itemStyle={{ color: '#cbd5e1' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-[200px] gap-2">
              <TestTube2 size={24} className="text-slate-300 dark:text-slate-700" />
              <p className="text-sm text-slate-400">No executions yet</p>
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Results by Project</h3>
            <button onClick={() => navigate('/reports')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">Full report <ArrowRight size={11} /></button>
          </div>
          {projectBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={projectBarData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barSize={14} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#131928', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#f1f5f9', fontSize: '12px' }} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Passed" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-sm text-slate-400">Create projects to see data</div>
          )}
        </div>
      </div>

      {/* Row: Projects + Open Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Recent Projects</h3>
            <button onClick={() => navigate('/projects')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">View all <ArrowRight size={11} /></button>
          </div>
          {projects.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-slate-400">
              <FolderKanban size={22} className="text-slate-300 dark:text-slate-700" />
              <p className="text-sm">No projects yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {projects.slice(0, 5).map(p => {
                const st      = getProjectStatus(p.status)
                const pExecs  = executions.filter(e => e.projectId === p.id)
                const pPassed = pExecs.filter(e => e.status === 'passed').length
                const pRate   = pExecs.length ? Math.round((pPassed / pExecs.length) * 100) : 0
                const pIssues = openIssues.filter(i => i.projectId === p.id).length
                const pTasks  = openTasks.filter(t => t.projectId === p.id).length
                return (
                  <button key={p.id} onClick={() => navigate(`/projects/${p.id}`)}
                    className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left group">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-100 to-primary-50 dark:from-primary-900/30 dark:to-primary-900/10 flex items-center justify-center flex-shrink-0">
                      <FolderKanban size={15} className="text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{p.name}</p>
                        <Badge label={st.label} color={st.color} size="sm" />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><CheckCircle2 size={10} className="text-emerald-500" />{pRate}% pass</span>
                        {pIssues > 0 && <span className="flex items-center gap-1"><Bug size={10} className="text-orange-400" />{pIssues}</span>}
                        {pTasks > 0  && <span className="flex items-center gap-1"><ClipboardList size={10} className="text-amber-400" />{pTasks}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${pRate >= 80 ? 'bg-emerald-500' : pRate >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pRate}%` }} />
                      </div>
                      <ArrowRight size={13} className="text-slate-300 dark:text-slate-700 group-hover:text-primary-500 transition-colors" />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Open Issues</h3>
            <button onClick={() => navigate('/issues')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">View all <ArrowRight size={11} /></button>
          </div>
          {recentOpenIssues.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2">
              <CheckCheck size={22} className="text-emerald-400" />
              <p className="text-sm font-medium text-emerald-500">All clear!</p>
              <p className="text-xs text-slate-400">No open issues</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {recentOpenIssues.map(issue => {
                const s    = SEVERITY_STYLE[issue.severity] ?? SEVERITY_STYLE.medium
                const proj = projects.find(x => x.id === issue.projectId)
                return (
                  <button key={issue.id} onClick={() => navigate('/issues')}
                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left">
                    <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${s.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{issue.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">{proj?.name ?? '—'}</p>
                    </div>
                    <span className={`text-[10px] font-bold uppercase flex-shrink-0 ${s.label}`}>{issue.severity}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row: Recent Runs + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Recent Test Runs</h3>
            <button onClick={() => navigate('/executions')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">View all <ArrowRight size={11} /></button>
          </div>
          {recentRuns.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-slate-400">
              <Activity size={22} className="text-slate-300 dark:text-slate-700" />
              <p className="text-sm">No test runs yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {recentRuns.map(run => {
                const pPassed = executions.filter(e => e.runId === run.id && e.status === 'passed').length
                const pTotal  = run.totalCases ?? 0
                const pct     = pTotal > 0 ? Math.round((pPassed / pTotal) * 100) : 0
                return (
                  <button key={run.id} onClick={() => navigate(`/executions/${run.id}`)}
                    className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left group">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                      {run.type === 'template' ? <LayoutTemplate size={14} className="text-primary-500" /> : <CircleDot size={14} className="text-slate-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{run.name}</p>
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold flex-shrink-0 ${
                          run.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        }`}>{run.status === 'completed' ? 'Done' : 'Running'}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span>{pTotal} item{pTotal !== 1 ? 's' : ''}</span>
                        <span>{pct}% passed</span>
                        <span>{formatDate(run.createdAt)}</span>
                      </div>
                    </div>
                    <ArrowRight size={13} className="text-slate-300 dark:text-slate-700 group-hover:text-primary-500 transition-colors flex-shrink-0" />
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Tasks Overview</h3>
            <button onClick={() => navigate('/tasks')} className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium flex items-center gap-1">View all <ArrowRight size={11} /></button>
          </div>
          <div className="p-5 space-y-3">
            {(['todo', 'in_progress', 'done', 'blocked'] as const).map(status => {
              const count = tasks.filter(t => t.status === status).length
              const cfg = {
                todo:        { label: 'To Do',      bar: 'bg-slate-300 dark:bg-slate-600', text: 'text-slate-500'                        },
                in_progress: { label: 'In Progress', bar: 'bg-blue-500',                   text: 'text-blue-600 dark:text-blue-400'      },
                done:        { label: 'Done',         bar: 'bg-emerald-500',                text: 'text-emerald-600 dark:text-emerald-400'},
                blocked:     { label: 'Blocked',      bar: 'bg-red-500',                    text: 'text-red-600 dark:text-red-400'        },
              }[status]
              const pct = tasks.length ? Math.round((count / tasks.length) * 100) : 0
              return (
                <div key={status}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{cfg.label}</span>
                    <span className={`font-semibold tabular-nums ${cfg.text}`}>{count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
            {tasks.length === 0 && (
              <div className="py-6 flex flex-col items-center gap-2 text-slate-400">
                <ClipboardList size={20} className="text-slate-300 dark:text-slate-700" />
                <p className="text-xs">No tasks yet</p>
              </div>
            )}
            {tasks.length > 0 && (
              <div className="mt-2 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between text-xs text-slate-400">
                <span>{tasks.length} total</span>
                <span>{tasks.filter(t => t.status === 'done').length} completed</span>
                <span className="text-emerald-500 font-medium">
                  {Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100)}% done
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  )
}
