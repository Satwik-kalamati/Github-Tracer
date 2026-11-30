import React, { useState, useEffect, useCallback } from 'react'
import {
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Terminal,
  Activity,
  User,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { GlassCard, Button, Badge } from '../shared'

const ACTIONS = [
  'ALL',
  'STUDENT_REGISTERED',
  'STUDENT_BULK_IMPORTED',
  'STUDENT_UPDATED',
  'STUDENT_STATUS_UPDATE',
  'STUDENT_DELETED',
  'STUDENT_PURGED',
  'STUDENT_SYNC_TRIGGERED',
  'STUDENT_CLAIM_SUCCESS',
  'STUDENT_CLAIM_FAILED_UNREGISTERED',
  'STUDENT_CLAIM_BLOCKED_SUSPENDED',
  'FACULTY_ACCOUNT_CREATED',
  'FACULTY_STATUS_UPDATED',
  'FACULTY_DELETED',
  'STAFF_LOGIN_SUCCESS',
  'STAFF_LOGIN_FAILED',
  'STAFF_ACCOUNT_LOCKED',
  'PASSWORD_CHANGED',
  'ACCESS_DENIED_ROLE',
  'ACCESS_DENIED_OWNER',
]

export default function AdminAuditPage({ notify }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionFilter, setActionFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [expandedLogId, setExpandedLogId] = useState(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getAuditLogs({
        action: actionFilter === 'ALL' ? undefined : actionFilter,
        search,
        page,
        limit: 15,
      })
      const data = res?.logs || res?.data?.logs || []
      const pagination = res?.pagination || res?.data?.pagination || {}
      setLogs(data)
      setTotalPages(pagination.totalPages || 1)
      setTotalCount(pagination.totalCount || data.length)
    } catch (err) {
      setError(err.message || 'Failed to fetch audit logs.')
    } finally {
      setLoading(false)
    }
  }, [actionFilter, search, page])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const getActionBadgeColor = (action) => {
    if (action.includes('FAILED') || action.includes('DENIED') || action.includes('LOCKED') || action.includes('BLOCKED')) {
      return 'border-[#fb7185]/40 bg-[#fb7185]/15 text-[#fb7185]'
    }
    if (action.includes('DELETED') || action.includes('PURGED')) {
      return 'border-[#fbbf24]/40 bg-[#fbbf24]/15 text-[#fbbf24]'
    }
    if (action.includes('SUCCESS') || action.includes('REGISTERED') || action.includes('IMPORTED') || action.includes('CREATED')) {
      return 'border-[#34d399]/40 bg-[#34d399]/15 text-[#34d399]'
    }
    return 'border-border bg-surface-2 text-text'
  }

  return (
    <div className="flex flex-col gap-6 select-none font-sans max-w-7xl mx-auto w-full pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-mono font-semibold tracking-wider text-[#ff4d6a]">
              COMPLIANCE & SECURITY AUDIT
            </span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-surface-2 text-text-muted border border-border">
              Immutable Records
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight mt-1">
            Institutional Audit Logs
          </h1>
          <p className="text-sm text-text-muted mt-1 max-w-2xl">
            Detailed log of security events, student claims, administrator enrollments, and access control verifications.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-2 border border-border hover:bg-surface-2 text-text text-xs font-semibold transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <GlassCard className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Filter by target ID, actor, or IP address..."
              className="w-full bg-surface-2 border border-border rounded-lg pl-10 pr-4 py-2 text-xs text-text placeholder:text-text-muted focus:outline-none focus:border-[#ff4d6a] transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Action Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted shrink-0">Action:</span>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value)
                setPage(1)
              }}
              className="bg-surface-2 border border-border rounded-lg px-3 py-2 text-xs text-text focus:outline-none focus:border-[#ff4d6a] cursor-pointer"
            >
              {ACTIONS.map((act) => (
                <option key={act} value={act}>{act}</option>
              ))}
            </select>
          </div>
        </div>

        <span className="text-xs text-text-muted">
          Showing <strong className="text-text">{logs.length}</strong> of <strong className="text-text">{totalCount}</strong> events
        </span>
      </GlassCard>

      {/* Logs Table */}
      {loading ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-surface-2 border border-border animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <GlassCard className="p-8 text-center text-[#fb7185] flex flex-col items-center justify-center gap-2">
          <AlertTriangle className="w-6 h-6" />
          <p className="text-sm font-semibold">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchLogs} className="mt-2">
            Retry
          </Button>
        </GlassCard>
      ) : logs.length === 0 ? (
        <GlassCard className="p-12 text-center text-text-muted flex flex-col items-center justify-center gap-2">
          <ShieldCheck className="w-8 h-8 text-text/30" />
          <p className="text-sm font-semibold">No audit logs found matching criteria.</p>
        </GlassCard>
      ) : (
        <GlassCard className="overflow-hidden border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-2 border-b border-border text-text-muted uppercase font-mono tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Event Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {logs.map((log) => {
                  const isExpanded = expandedLogId === log._id
                  const formattedTime = new Date(log.createdAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })

                  return (
                    <React.Fragment key={log._id}>
                      <tr className="hover:bg-surface-2 transition-colors">
                        <td className="py-3 px-4 font-mono text-text-muted whitespace-nowrap">
                          {formattedTime}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${getActionBadgeColor(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-surface-2 flex items-center justify-center text-[10px] font-bold text-text">
                              {(log.actorRole || 'sys').charAt(0).toUpperCase()}
                            </span>
                            <span className="text-text font-mono text-[11px]">
                              {log.actorId?.username || log.actorId?.name || (log.actorRole === 'admin' ? 'Admin' : log.actorRole || 'System')}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-text-muted">
                          {log.targetType}: <span className="text-text">{log.targetId?.slice(0, 16) || '-'}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-text-muted text-[11px]">
                          {log.ipAddress || '127.0.0.1'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setExpandedLogId(isExpanded ? null : log._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-text-muted hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
                          >
                            <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                            {isExpanded ? (
                              <ChevronDown className="w-3 h-3" />
                            ) : (
                              <ChevronRight className="w-3 h-3" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Collapsible Details Drawer */}
                      {isExpanded && (
                        <tr className="bg-surface">
                          <td colSpan={6} className="p-4 border-t border-b border-border">
                            <div className="flex flex-col gap-2">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
                                Payload Telemetry & Client Metadata:
                              </span>
                              <pre className="p-3 rounded-lg bg-black/60 border border-border text-text font-mono text-[11px] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                                {JSON.stringify(log.details || log, null, 2)}
                              </pre>
                              {log.userAgent && (
                                <span className="text-[10px] text-text-muted font-mono">
                                  User-Agent: {log.userAgent}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs text-text-muted font-mono px-3">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
