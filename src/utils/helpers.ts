import { Timestamp } from 'firebase/firestore'
import { format, formatDistanceToNow } from 'date-fns'
import { PROJECT_STATUSES, EXECUTION_STATUSES, PRIORITIES, SEVERITIES, ISSUE_STATUSES } from './constants'

export function formatDate(ts: Timestamp | null | undefined): string {
  if (!ts) return '—'
  return format(ts.toDate(), 'MMM d, yyyy')
}

export function formatDateTime(ts: Timestamp | null | undefined): string {
  if (!ts) return '—'
  return format(ts.toDate(), 'MMM d, yyyy HH:mm')
}

export function timeAgo(ts: Timestamp | null | undefined): string {
  if (!ts) return '—'
  return formatDistanceToNow(ts.toDate(), { addSuffix: true })
}

export function getStatusConfig(value: string, list: typeof PROJECT_STATUSES) {
  return list.find(s => s.value === value) ?? { label: value, color: 'bg-slate-100 text-slate-700' }
}

export function getProjectStatus(value: string) {
  return getStatusConfig(value, PROJECT_STATUSES)
}

export function getExecutionStatus(value: string) {
  return getStatusConfig(value, EXECUTION_STATUSES)
}

export function getPriority(value: string) {
  return getStatusConfig(value, PRIORITIES)
}

export function getSeverity(value: string) {
  return getStatusConfig(value, SEVERITIES)
}

export function getIssueStatus(value: string) {
  return getStatusConfig(value, ISSUE_STATUSES)
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function getReleaseReadiness(passed: number, total: number): {
  percent: number
  label: string
  color: string
} {
  if (total === 0) return { percent: 0, label: 'No Tests', color: 'text-slate-500' }
  const percent = Math.round((passed / total) * 100)
  if (percent === 100) return { percent, label: 'Ready to Release', color: 'text-green-500' }
  if (percent >= 80) return { percent, label: 'Needs Review', color: 'text-amber-500' }
  return { percent, label: 'Not Ready', color: 'text-red-500' }
}
