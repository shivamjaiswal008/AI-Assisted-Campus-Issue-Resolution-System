export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge s-${status.toLowerCase().replace(' ', '-')}`}>{status}</span>
}

export function PriorityBadge({ priority }: { priority: string }) {
  return <span className={`badge p-${priority.toLowerCase()}`}>{priority}</span>
}
