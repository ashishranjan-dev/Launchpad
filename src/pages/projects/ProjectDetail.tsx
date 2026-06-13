import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ProjectService, TestCaseService, IssueService, CategoryService } from '@/services'
import { useOrganization } from '@/contexts/OrganizationContext'
import { PageSpinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'
import { getProjectStatus, getExecutionStatus, getReleaseReadiness, formatDate } from '@/utils/helpers'
import { ArrowLeft, TestTube2, Bug, Tag, Rocket } from 'lucide-react'
import type { Project, TestCase, Issue, Category } from '@/types'
import { StatCard } from '@/components/ui/StatCard'
import { CheckCircle2, XCircle, Clock } from 'lucide-react'

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentOrg } = useOrganization()
  const [project, setProject] = useState<Project | null>(null)
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [issues, setIssues] = useState<Issue[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id || !currentOrg) return
    ProjectService.getById(id).then(p => { if (p) setProject(p); setLoading(false) })
    const u1 = TestCaseService.subscribeByProject(currentOrg.id, id, setTestCases)
    const u2 = IssueService.subscribeByProject(currentOrg.id, id, setIssues)
    const u3 = CategoryService.subscribeByProject(currentOrg.id, id, setCategories)
    return () => { u1(); u2(); u3() }
  }, [id, currentOrg])

  if (loading) return <PageSpinner />
  if (!project) return <div className="text-center py-20 text-slate-500">Project not found.</div>

  const readiness = getReleaseReadiness(testCases.length, testCases.length)
  const openIssues = issues.filter(i => i.status === 'open').length
  const st = getProjectStatus(project.status)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/projects')} className="btn btn-secondary py-1.5 px-3">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{project.name}</h2>
            <Badge label={st.label} color={st.color} />
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{project.description || 'No description'}</p>
        </div>
      </div>

      {/* Meta */}
      <div className="card p-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div><p className="text-slate-400 text-xs mb-0.5">Version</p><p className="font-medium">{project.version || '—'}</p></div>
          <div><p className="text-slate-400 text-xs mb-0.5">Environment</p><p className="font-medium">{project.environment || '—'}</p></div>
          <div><p className="text-slate-400 text-xs mb-0.5">Start Date</p><p className="font-medium">{formatDate(project.startDate)}</p></div>
          <div><p className="text-slate-400 text-xs mb-0.5">Target Date</p><p className="font-medium">{formatDate(project.targetDate)}</p></div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Categories" value={categories.length} icon={Tag} iconColor="text-blue-600" iconBg="bg-blue-100 dark:bg-blue-900/30" />
        <StatCard label="Test Cases" value={testCases.length} icon={TestTube2} iconColor="text-purple-600" iconBg="bg-purple-100 dark:bg-purple-900/30" />
        <StatCard label="Open Issues" value={openIssues} icon={Bug} iconColor="text-red-600" iconBg="bg-red-100 dark:bg-red-900/30" />
        <StatCard label="Pass Rate" value={`${readiness.percent}%`} icon={Rocket} iconColor="text-green-600" iconBg="bg-green-100 dark:bg-green-900/30" />
      </div>

      {/* Quick nav */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: 'Test Cases', icon: TestTube2, to: '/test-cases', count: testCases.length },
          { label: 'Issues', icon: Bug, to: '/issues', count: issues.length },
          { label: 'Categories', icon: Tag, to: '/categories', count: categories.length },
        ].map(({ label, icon: Icon, to, count }) => (
          <button
            key={to}
            onClick={() => navigate(to)}
            className="card p-4 flex items-center gap-3 hover:shadow-md transition-shadow text-left"
          >
            <Icon size={20} className="text-primary-500" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{label}</p>
              <p className="text-xs text-slate-400">{count} item{count !== 1 ? 's' : ''}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
