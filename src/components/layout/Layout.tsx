import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { Modal } from '@/components/ui/Modal'
import { CreateOrganizationForm } from '@/components/shared/CreateOrganizationForm'
import { InvitationBanner } from '@/components/InvitationBanner'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/projects':      'Projects',
  '/categories':    'Categories',
  '/test-cases':    'Test Cases',
  '/templates':     'Templates',
  '/executions':    'Executions',
  '/issues':        'Issues',
  '/tasks':         'Tasks',
  '/reports':       'Reports',
  '/organizations': 'Organizations',
  '/members':       'Members',
  '/settings':      'Settings',
}

const DARK_KEY = 'launchpad_dark'

export function Layout({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(DARK_KEY)
    if (saved !== null) return saved === 'true'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [createOrgOpen, setCreateOrgOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    if (dark) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
    localStorage.setItem(DARK_KEY, String(dark))
  }, [dark])

  const title = Object.entries(PAGE_TITLES).find(([path]) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
  )?.[1] ?? 'LaunchPad'

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar onCreateOrg={() => setCreateOrgOpen(true)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar dark={dark} onToggleDark={() => setDark(!dark)} title={title} />
        <main className="flex-1 overflow-y-auto bg-slate-50/80 dark:bg-[#0c0f17]">
          <InvitationBanner />
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>

      <Modal
        open={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
        title="Create Organization"
        description="Set up a new workspace for your team"
      >
        <CreateOrganizationForm onSuccess={() => setCreateOrgOpen(false)} />
      </Modal>
    </div>
  )
}
