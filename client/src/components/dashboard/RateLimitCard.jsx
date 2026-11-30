import React, { useState, useEffect } from 'react'
import { Shield, Clock, Zap, AlertTriangle } from 'lucide-react'
import { GlassCard, Badge, ProgressBar } from '../shared'

export default function RateLimitCard({ rateLimitData }) {
  const limit = rateLimitData?.limit || 5000
  const remaining = rateLimitData?.remaining !== undefined ? rateLimitData.remaining : 4982
  // Requirement: Remaining + Used must always equal limit
  const used = Math.max(0, limit - remaining)
  const isAuthenticated = rateLimitData?.isAuthenticated ?? limit > 60
  const resetAtTime = rateLimitData?.resetAt ? new Date(rateLimitData.resetAt).getTime() : Date.now() + 42 * 60000

  // Live countdown to reset time
  const [minutesLeft, setMinutesLeft] = useState(() => {
    const diff = Math.max(0, Math.floor((resetAtTime - Date.now()) / 60000))
    return diff || 42
  })

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((resetAtTime - Date.now()) / 60000))
      setMinutesLeft(diff)
    }, 30000)
    return () => clearInterval(timer)
  }, [resetAtTime])

  const percentage = Math.round((remaining / limit) * 100)

  return (
    <GlassCard className="p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-surface-2 border border-border text-accent">
              <Zap className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-text tracking-tight">GitHub API Rate Limit</h2>
          </div>
          <Badge variant={isAuthenticated ? 'success' : 'warning'} size="sm">
            {isAuthenticated ? 'Authenticated (5,000/hr)' : 'Unauthenticated (60/hr)'}
          </Badge>
        </div>

        {/* Requests Metric */}
        <div className="mt-2 mb-3">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-xs text-text-muted font-sans">Remaining Requests:</span>
            <span className="font-mono text-sm font-bold text-text">
              {remaining.toLocaleString()} <span className="text-text-muted font-normal">/ {limit.toLocaleString()}</span>
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-surface-2 border border-border overflow-hidden relative">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                percentage > 50
                  ? 'bg-gradient-to-r from-emerald-500 to-[#34d399]'
                  : percentage > 20
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                  : 'bg-gradient-to-r from-red-600 to-[#c8102e]'
              }`}
              style={{ width: `${Math.min(100, Math.max(3, percentage))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Used & Reset Countdown Footer */}
      <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-text-muted">
          <span className="text-text-muted">Used:</span>
          <span className="font-mono font-bold text-text">{used.toLocaleString()}</span>
        </div>

        <div className="flex items-center gap-1 text-text-muted font-mono">
          <Clock className="w-3.5 h-3.5 text-text-muted" />
          <span>Resets in {minutesLeft}m</span>
        </div>
      </div>
    </GlassCard>
  )
}
