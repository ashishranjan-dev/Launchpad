import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Tag, TestTube2, PlayCircle,
  Bug, BarChart3, Settings, Users, Building2, Layers,
  LayoutTemplate, ClipboardList, ChevronDown,
} from 'lucide-react'
import { WorkspaceSwitcher } from './WorkspaceSwitcher'
import { clsx } from 'clsx'

const topItems = [
  { to: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/projects',   label: 'Projects',   icon: FolderKanban },
  { to: '/categories', label: 'Categories', icon: Tag },
]

const workItems = [
  { to: '/test-cases', label: 'Test Cases', icon: TestTube2 },
  { to: '/issues',     label: 'Issues',     icon: Bug },
  { to: '/tasks',      label: 'Tasks',      icon: ClipboardList },
]

const bottomItems = [
  { to: '/templates',  label: 'Templates',  icon: LayoutTemplate },
  { to: '/executions', label: 'Executions', icon: PlayCircle },
  { to: '/reports',    label: 'Reports',    icon: BarChart3 },
]

const orgItems = [
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/members',       label: 'Members',       icon: Users },
  { to: '/settings',      label: 'Settings',      icon: Settings },
]

interface SidebarProps { onCreateOrg: () => void }

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: React.ElementType }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        clsx('sidebar-item group', isActive ? 'sidebar-item-active' : 'sidebar-item-inactive')
      }
    >
      {({ isActive }) => (
        <>
          <span className={clsx(
            'flex items-center justify-center w-7 h-7 rounded-lg transition-all duration-150 flex-shrink-0',
            isActive ? 'bg-white/25 shadow-sm' : 'bg-slate-100 dark:bg-slate-800/60'
          )}>
            <Icon size={14} />
          </span>
          <span className="flex-1 text-sm">{label}</span>
        </>
      )}
    </NavLink>
  )
}

function NavSection({ title, items }: { title: string; items: typeof topItems }) {
  return (
    <div>
      <p className="px-3 mb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest">{title}</p>
      <div className="space-y-0.5">
        {items.map(item => <NavItem key={item.to} {...item} />)}
      </div>
    </div>
  )
}

function WorkItemsSection() {
  const [open, setOpen] = useState(true)
  const isAnyActive = workItems.some(item => window.location.pathname.startsWith(item.to))

  return (
    <div>
      <button
        onClick={() => setOpen(v => !v)}
        className={clsx(
          'w-full flex items-center justify-between px-3 mb-1.5 group',
        )}
      >
        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest">Work Items</p>
        <ChevronDown
          size={11}
          className={clsx(
            'text-slate-400 transition-transform duration-200',
            open ? 'rotate-0' : '-rotate-90'
          )}
        />
      </button>
      {open && (
        <div className="space-y-0.5">
          {workItems.map(item => <NavItem key={item.to} {...item} />)}
        </div>
      )}
    </div>
  )
}

export function Sidebar({ onCreateOrg }: SidebarProps) {
  return (
    <aside className="w-[260px] flex-shrink-0 h-screen flex flex-col bg-white dark:bg-[#0e1320] border-r border-slate-100 dark:border-slate-800/80">
      {/* Logo */}
      <div className="px-4 pt-5 pb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Layers size={17} className="text-white" />
            </div>
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white dark:border-[#0e1320]" />
          </div>
          <div>
            <p className="text-[15px] font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">LaunchPad</p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-none">Workspace Platform</p>
          </div>
        </div>
      </div>

      {/* Workspace Switcher */}
      <div className="px-3 pb-2 flex-shrink-0">
        <WorkspaceSwitcher onCreateOrg={onCreateOrg} />
      </div>

      <div className="mx-4 my-1 h-px bg-slate-100 dark:bg-slate-800/80 flex-shrink-0" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <NavSection title="Workspace" items={topItems} />
        <WorkItemsSection />
        <NavSection title="Testing" items={bottomItems} />
        <NavSection title="Manage" items={orgItems} />
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 flex-shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-400 dark:text-slate-600 font-medium">v1.0.0</span>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] text-slate-400 dark:text-slate-600">Live</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
