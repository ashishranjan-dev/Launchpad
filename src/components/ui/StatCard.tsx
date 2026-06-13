import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  iconColor: string
  iconBg: string
  trend?: { value: string; positive: boolean }
  subtitle?: string
}

export function StatCard({ label, value, icon: Icon, iconColor, iconBg, trend, subtitle }: StatCardProps) {
  return (
    <div className="card p-5 group hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center flex-shrink-0 shadow-sm`}>
          <Icon size={20} className={iconColor} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${trend.positive ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
            {trend.positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {trend.value}
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-0.5 tabular-nums">{value}</p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      {subtitle && <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
  )
}
