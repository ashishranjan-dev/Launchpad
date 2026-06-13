import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Plus, Check, Sparkles } from 'lucide-react'
import { useOrganization } from '@/contexts/OrganizationContext'
import { Avatar } from '@/components/ui/Avatar'

interface WorkspaceSwitcherProps {
  onCreateOrg: () => void
}

export function WorkspaceSwitcher({ onCreateOrg }: WorkspaceSwitcherProps) {
  const { organizations, currentOrg, switchOrganization } = useOrganization()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/50 transition-all group"
      >
        {currentOrg ? (
          <Avatar name={currentOrg.name} size="xs" />
        ) : (
          <div className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0 text-left">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate leading-none">
            {currentOrg?.name ?? 'Select workspace'}
          </p>
        </div>
        <ChevronDown
          size={13}
          className={`text-slate-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 bg-white dark:bg-[#131928] border border-slate-200/80 dark:border-slate-700/50 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/30 z-50 py-1.5 animate-slide-in overflow-hidden">
          <p className="px-3.5 py-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest">
            Workspaces
          </p>
          <div className="max-h-48 overflow-y-auto">
            {organizations.map(org => (
              <button
                key={org.id}
                onClick={() => { switchOrganization(org.id); setOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Avatar name={org.name} size="xs" />
                <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-300 truncate text-left">
                  {org.name}
                </span>
                {org.id === currentOrg?.id && (
                  <Check size={13} className="text-primary-500 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
            <button
              onClick={() => { setOpen(false); onCreateOrg() }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group"
            >
              <div className="w-6 h-6 rounded-lg bg-primary-50 dark:bg-primary-900/30 border border-dashed border-primary-300 dark:border-primary-700 flex items-center justify-center group-hover:bg-primary-100 transition-colors">
                <Plus size={12} className="text-primary-500" />
              </div>
              <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">New organization</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
