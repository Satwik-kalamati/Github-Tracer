import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { useUiStore } from '../state/uiStore'

export function useDashboard() {
  const role = useUiStore((state) => state.role)
  return useQuery({ queryKey: ['dashboard', role], queryFn: () => api.getDashboard({ role }) })
}

export function useDepartmentAnalytics(params = {}) {
  return useQuery({ queryKey: ['department-analytics', params], queryFn: () => api.getDepartmentAnalytics(params) })
}

export function useStudents(params = {}, options = {}) {
  return useQuery({ queryKey: ['students', params], queryFn: () => api.listStudents(params), ...options })
}

export function useStudentContributions(id, params = {}) {
  return useQuery({ queryKey: ['student-contributions', id, params], queryFn: () => api.getStudentContributions(id, params), enabled: Boolean(id) })
}

export function useCohortContributions(params = {}, enabled = true) {
  return useQuery({ queryKey: ['cohort-contributions', params], queryFn: () => api.getCohortContributions(params), enabled })
}

export function useRepositories(params = {}) {
  return useQuery({ queryKey: ['repositories', params], queryFn: () => api.listRepositories(params) })
}

export function useProjects(params = {}) {
  return useQuery({ queryKey: ['projects', params], queryFn: () => api.listProjects(params) })
}

export function useNotifications() {
  return useQuery({ queryKey: ['notifications'], queryFn: () => api.getNotifications() })
}

export function usePrivacy() {
  return useQuery({ queryKey: ['privacy'], queryFn: () => api.getPrivacy() })
}

export function useReport(period = 'weekly') {
  return useQuery({ queryKey: ['report', period], queryFn: () => api.getReport(period) })
}

export function useEvents() {
  return useQuery({ queryKey: ['events'], queryFn: () => api.getEvents() })
}

export function useAudit() {
  return useQuery({ queryKey: ['audit'], queryFn: () => api.getAudit() })
}

export function useSyncStatus() {
  return useQuery({ queryKey: ['sync-status'], queryFn: () => api.getSyncStatus() })
}
