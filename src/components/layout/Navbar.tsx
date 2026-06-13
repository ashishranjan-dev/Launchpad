import { useState, useRef, useEffect } from 'react'
import { Sun, Moon, Bell, LogOut, User, ChevronDown, Search } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Avatar } from '@/components/ui/Avatar'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

interface NavbarProps {
  dark: boolean
  onToggleDark: () => void
  title?: string
}

export function Navbar({ dark, onToggleDark, title }: NavbarProps) {
  const { userProfile, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleLogout = async () => {
    try { await logout(); navigate('/login') }
    catch { toast.error('Failed to log out') }
  }

  return (
    <header className="h-16 bg-white/80 dark:bg-[#0e1320]/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between px-6 flex-shrink-0 sticky top-0 z-30">
      {/* Title */}
      <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
        {title}
      </h1>

      <div className="flex items-center gap-1">
        {/* Dark Mode */}
        <button
          onClick={onToggleDark}
          className="btn btn-ghost w-9 h-9 p-0 rounded-xl"
          title={dark ? 'Light mode' : 'Dark mode'}
        >
          {dark
            ? <Sun size={17} className="text-amber-400" />
            : <Moon size={17} />
          }
        </button>

        {/* Notifications */}
        <button className="btn btn-ghost w-9 h-9 p-0 rounded-xl relative" title="Notifications">
          <Bell size={17} />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full ring-2 ring-white dark:ring-[#0e1320]" />
        </button>

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* User Menu */}
        {userProfile && (
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <Avatar name={userProfile.name} photoURL={userProfile.photoURL} size="sm" />
              <div className="hidden sm:block text-left">
                <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-none">
                  {userProfile.name.split(' ')[0]}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[120px]">
                  {userProfile.email}
                </p>
              </div>
              <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
              <div className="absolute top-full right-0 mt-2 w-52 bg-white dark:bg-[#131928] border border-slate-200/80 dark:border-slate-700/50 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/30 z-50 py-1.5 animate-slide-in overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{userProfile.name}</p>
                  <p className="text-xs text-slate-400 truncate">{userProfile.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => { navigate('/settings'); setMenuOpen(false) }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <User size={15} className="text-slate-400" />
                    Profile & Settings
                  </button>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <LogOut size={15} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
