interface BadgeProps {
  label: string
  color: string
  size?: 'sm' | 'md'
}

export function Badge({ label, color, size = 'md' }: BadgeProps) {
  return (
    <span className={`badge ${color} ${size === 'sm' ? 'text-[10px] px-2 py-0.5' : ''}`}>
      {label}
    </span>
  )
}
