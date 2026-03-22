import type { ResidentStatus } from '../../lib/types'

interface StatusBadgeProps {
  status: ResidentStatus
  onClick?: () => void
}

const STATUS_COLORS: Record<ResidentStatus, string> = {
  new: 'bg-blue-100 text-blue-800 hover:bg-blue-200',
  contacted: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
  active: 'bg-green-100 text-green-800 hover:bg-green-200',
}

const NEXT_STATUS: Record<ResidentStatus, ResidentStatus> = {
  new: 'contacted',
  contacted: 'active',
  active: 'new',
}

export function StatusBadge({ status, onClick }: StatusBadgeProps) {
  const color = STATUS_COLORS[status]
  const next = NEXT_STATUS[status]

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
        onClick ? `${color} cursor-pointer` : color
      }`}
      title={onClick ? `Click to cycle to ${next}` : undefined}
    >
      {status}
    </button>
  )
}
