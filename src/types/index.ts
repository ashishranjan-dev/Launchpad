import { Timestamp } from 'firebase/firestore'

export interface User {
  uid: string
  name: string
  email: string
  photoURL: string | null
  createdAt: Timestamp
  lastLogin: Timestamp
}

export interface Organization {
  id: string
  name: string
  description: string
  logo: string | null
  ownerId: string
  createdAt: Timestamp
  website?: string
  industry?: string
  size?: string
  location?: string
  type?: 'company' | 'team' | 'personal' | 'freelance' | 'other'
  updatedAt?: Timestamp
}

export type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer'

export interface OrganizationMember {
  id: string
  organizationId: string
  userId: string
  role: MemberRole
  joinedAt: Timestamp
  userName?: string
  userEmail?: string
  userPhotoURL?: string | null
}

export interface OrganizationInvite {
  id: string
  organizationId: string
  organizationName?: string
  email: string
  role: MemberRole
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  createdAt: Timestamp
  invitedBy: string
  invitedByName?: string
}

export type ProjectStatus = 'draft' | 'planning' | 'testing' | 'review' | 'approved' | 'rejected' | 'released'

export interface Project {
  id: string
  organizationId: string
  name: string
  description: string
  version: string
  environment: string
  status: ProjectStatus
  createdBy: string
  startDate: Timestamp | null
  targetDate: Timestamp | null
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Category {
  id: string
  organizationId: string
  projectId: string
  name: string
  createdAt: Timestamp
}

export type Priority = 'critical' | 'high' | 'medium' | 'low'

export interface TestCase {
  id: string
  organizationId: string
  projectId: string
  categoryId: string
  title: string
  description: string
  priority: Priority
  expectedResult: string
  notes: string
  createdBy: string
  createdAt: Timestamp
}

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type IssueStatus = 'open' | 'in_progress' | 'fixed' | 'verified' | 'closed'

export interface Issue {
  id: string
  organizationId: string
  projectId: string
  testCaseId: string | null
  title: string
  description: string
  severity: Severity
  status: IssueStatus
  assignedTo: string | null
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked'

export interface Task {
  id: string
  organizationId: string
  projectId: string
  categoryId: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  assignedTo: string | null
  dueDate: Timestamp | null
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type ItemType = 'testCase' | 'issue' | 'task'

export interface TemplateItem {
  type: ItemType
  id: string
}

export interface TestTemplate {
  id: string
  organizationId: string
  projectId: string
  name: string
  description: string
  items: TemplateItem[]
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type RunStatus = 'in_progress' | 'completed' | 'aborted'

export interface TestRun {
  id: string
  organizationId: string
  projectId: string
  name: string
  type: 'single' | 'template'
  templateId: string | null
  templateName: string | null
  status: RunStatus
  totalCases: number
  passedCount: number
  failedCount: number
  blockedCount: number
  notTestedCount: number
  createdBy: string
  createdAt: Timestamp
  completedAt: Timestamp | null
}

export type ExecutionStatus = 'pending' | 'passed' | 'failed' | 'blocked' | 'skipped'

export interface TestExecution {
  id: string
  organizationId: string
  projectId: string
  runId: string
  itemType: ItemType
  itemId: string
  itemTitle: string
  itemCategory: string
  priority: Priority
  status: ExecutionStatus
  remarks: string
  evidenceUrls: string[]
  executedBy: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Comment {
  id: string
  organizationId: string
  parentId: string
  parentType: 'issue' | 'testCase' | 'project' | 'task'
  userId: string
  message: string
  createdAt: Timestamp
}

export interface DashboardStats {
  totalProjects: number
  activeProjects: number
  totalTestCases: number
  passedTests: number
  failedTests: number
  pendingTests: number
  openIssues: number
  passRate: number
}
