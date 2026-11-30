import React from 'react'

export default function Skeleton({
  variant = 'rectangular', // 'text' | 'circular' | 'rectangular'
  width,
  height,
  className = '',
}) {
  const variantStyles = {
    text: 'rounded-[4px] h-4 w-full',
    circular: 'rounded-full',
    rectangular: 'rounded-[10px]',
  }

  return (
    <div
      className={`relative overflow-hidden bg-white/[0.08] border border-white/[0.12] ${
        variantStyles[variant] || variantStyles.rectangular
      } ${className}`}
      style={{
        width: width,
        height: height,
      }}
    >
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/[0.14] to-transparent" />
      <style>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  )
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`p-5 rounded-[12px] bg-white/[0.08] border border-white/[0.15] ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <Skeleton variant="circular" width="40px" height="40px" />
        <div className="flex-1 flex flex-col gap-2">
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="40%" height="12px" />
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} variant="text" width={i === lines - 1 ? '75%' : '100%'} />
        ))}
      </div>
    </div>
  )
}
