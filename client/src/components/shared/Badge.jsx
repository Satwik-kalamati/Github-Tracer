import React from 'react'

export default function Badge({
  variant, // 'in-progress' | 'planning' | 'completed' | 'success' | 'warning' | 'danger' | 'accent' | 'neutral'
  children,
  className = '',
  size = 'md', // 'sm' | 'md'
  dot = false,
}) {
  // Normalize status text if variant isn't explicitly specified
  const text = typeof children === 'string' ? children.trim().toLowerCase() : ''
  let resolvedVariant = variant

  if (!resolvedVariant) {
    if (text === 'in progress' || text === 'in-progress' || text === 'active') {
      resolvedVariant = 'in-progress'
    } else if (text === 'planning' || text === 'not started' || text === 'declared') {
      resolvedVariant = 'planning'
    } else if (text === 'completed' || text === 'complete' || text === 'done' || text === 'verified' || text === 'on track') {
      resolvedVariant = 'completed'
    } else if (text === 'overdue' || text === 'failed' || text === 'blocked') {
      resolvedVariant = 'danger'
    } else {
      resolvedVariant = 'neutral'
    }
  }

  // High-contrast, WCAG AA compliant badge tokens across both light and dark themes
  const variantStyles = {
    'in-progress': 'border border-rose-300 dark:border-[#ff6b81] text-rose-700 dark:text-[#ff6b81] bg-rose-50 dark:bg-transparent font-medium',
    'planning': 'border border-border text-text-muted bg-surface-2 font-medium',
    'completed': 'bg-emerald-50 dark:bg-[#34d399]/15 text-emerald-700 dark:text-[#34d399] border border-emerald-300 dark:border-[#34d399]/40 font-semibold',
    'success': 'bg-emerald-50 dark:bg-[#34d399]/15 text-emerald-700 dark:text-[#34d399] border border-emerald-300 dark:border-[#34d399]/40 font-semibold',
    'warning': 'border border-amber-300 dark:border-[#fbbf24]/50 text-amber-800 dark:text-[#fbbf24] bg-amber-50 dark:bg-[#fbbf24]/10 font-semibold',
    'danger': 'border border-rose-300 dark:border-[#fb7185]/50 text-rose-700 dark:text-[#fb7185] bg-rose-50 dark:bg-[#fb7185]/10 font-semibold',
    'accent': 'border border-rose-300 dark:border-[#ff4d6a]/60 text-accent dark:text-[#ff4d6a] bg-accent-soft font-semibold',
    'neutral': 'border border-border text-text-muted bg-surface-2 font-medium',
  }

  const dotColors = {
    'in-progress': 'bg-rose-600 dark:bg-[#ff6b81]',
    'planning': 'bg-text-muted',
    'completed': 'bg-emerald-600 dark:bg-[#34d399]',
    'success': 'bg-emerald-600 dark:bg-[#34d399]',
    'warning': 'bg-amber-600 dark:bg-[#fbbf24]',
    'danger': 'bg-rose-600 dark:bg-[#fb7185]',
    'accent': 'bg-accent',
    'neutral': 'bg-text-muted',
  }

  const sizeStyles = {
    sm: 'text-caption px-2 py-0.5 gap-1',
    md: 'text-caption px-2.5 py-1 gap-1.5',
  }

  return (
    <span
      className={`inline-flex items-center font-body text-caption font-semibold normal-case tracking-normal rounded-full backdrop-blur-sm select-none ${sizeStyles[size] || sizeStyles.md
        } ${variantStyles[resolvedVariant] || variantStyles.neutral} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${dotColors[resolvedVariant] || dotColors.neutral
            }`}
        />
      )}
      <span>{children}</span>
    </span>
  )
}
