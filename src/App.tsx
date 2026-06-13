import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { OrganizationProvider } from '@/contexts/OrganizationContext'
import { Layout } from '@/components/layout/Layout'
import { PageSpinner } from '@/components/ui/Spinner'

import Login from '@/pages/auth/Login'
import Dashboard from '@/pages/dashboard/Dashboard'
import Projects from '@/pages/projects/Projects'
import ProjectDetail from '@/pages/projects/ProjectDetail'
import Categories from '@/pages/categories/Categories'
import TestCases from '@/pages/testcases/TestCases'
import Templates from '@/pages/templates/Templates'
import TestExecutions from '@/pages/executions/TestExecutions'
import ExecutionRun from '@/pages/executions/ExecutionRun'
import Issues from '@/pages/issues/Issues'
import Tasks from '@/pages/tasks/Tasks'
import Reports from '@/pages/reports/Reports'
import Organizations from '@/pages/organizations/Organizations'
import Members from '@/pages/members/Members'
import Settings from '@/pages/settings/Settings'

function ProtectedRoutes() {
  const { currentUser, loading } = useAuth()
  if (loading) return <PageSpinner />
  if (!currentUser) return <Navigate to="/login" replace />
  return (
    <OrganizationProvider>
      <Layout>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/test-cases" element={<TestCases />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/executions" element={<TestExecutions />} />
          <Route path="/executions/:runId" element={<ExecutionRun />} />
          <Route path="/issues" element={<Issues />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/members" element={<Members />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </OrganizationProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
