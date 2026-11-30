import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, Database, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react'
import { GlassCard, Badge } from '../shared'
import { api } from '../../services/api'

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Never'
  const date = new Date(dateInput)
  const now = new Date()
  const diffSec = Math.floor((now - date) / 1000)

  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

export default function DataSyncCard({ syncTelemetry, notify, onSyncTriggered }) {
  const [isSyncing, setIsSyncing] = useState(false)

  const status = syncTelemetry?.liveStatus || 'Live Sync'
  const lastSynced = formatRelativeTime(syncTelemetry?.lastSyncedAt)
  const trackedRepos = syncTelemetry?.trackedRepositoriesCount || syncTelemetry?.totalRepositories || 0
  const trackedStudents = syncTelemetry?.trackedStudents || 0
  const totalStudents = syncTelemetry?.totalStudents || 0
  const nextSyncMin = syncTelemetry?.nextScheduledSyncMinutes || 48

  const handleManualSync = async () => {
    setIsSyncing(true)
    try {
      await api.triggerSyncCohort({})
      notify?.('Cohort background sync job dispatched successfully.')
      onSyncTriggered?.()
    } catch (err) {
      notify?.(`Sync failed: ${err.message}`)
    } finally {
      setIsSyncing(false)
    }
  }

  const badgeVariant =
    status === 'Live Sync'
      ? 'success'
      : status === 'Syncing...'
      ? 'warning'
      : status === 'Failed'
      ? 'danger'
      : 'neutral'

  return (
    <GlassCard className="p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-surface-2 border border-border text-emerald-400">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-text tracking-tight">Data Synchronization</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Badge variant={badgeVariant} size="sm">
              {isSyncing ? 'Syncing...' : status}
            </Badge>
          </div>
        </div>

        <div className="space-y-1.5 my-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-muted">Last database sync:</span>
            <span className="font-mono text-text font-medium">{lastSynced}</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-text-muted">Tracking repositories:</span>
            <span className="font-mono text-text font-medium">
              {trackedRepos} repos
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-text-muted">Tracked students:</span>
            <span className="font-mono text-text font-medium">
              {trackedStudents} / {totalStudents}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-border flex items-center justify-between">
        <button
          type="button"
          onClick={handleManualSync}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:opacity-80 transition-opacity cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
        </button>

        <Link
          to="/repositories"
          className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-text hover:underline transition-colors"
        >
          <span>Manage Repos</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </GlassCard>
  )
}
