export type Role = 'student' | 'admin' | 'staff'
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'

export interface Department { id: number; name: string }
export interface User { id: number; name: string; email: string; role: Role; is_active: boolean; department: Department | null }
export interface Meta { categories: string[]; statuses: string[]; departments: Department[] }

export interface Similar { id: number; title: string; location: string; status: string; score: number }
export interface Suggestion {
  engine: string; category: string; priority: Priority; reason: string; location: string
  department: string; confidence: number | null; similar?: Similar[]; similar_count?: number
}

export interface Complaint {
  id: number; title: string; description: string; location: string; category: string
  priority: Priority; status: string; overdue: boolean; created_at: string; due_at: string
  resolved_at: string | null; resolution_note: string | null; student_name: string
  assignee_id: number | null; assignee_name: string | null
  department_id: number | null; department_name: string | null
}
export interface ComplaintDetail extends Complaint {
  history: { status: string; note: string; created_at: string; user_name: string }[]
  ai: Suggestion | null
  next_statuses: string[]
}
export interface Notice { id: number; complaint_id: number; message: string; is_read: boolean; created_at: string }

export interface Analytics {
  total: number; pending: number; ongoing: number; resolved: number; overdue: number
  avg_resolution_hours: number | null; within_sla_percent: number | null
  by_status: Count[]; by_department: Count[]; by_category: Count[]; by_location: Count[]
  repeated: { category: string; location: string; count: number }[]
}
export interface Count { name: string; count: number }
