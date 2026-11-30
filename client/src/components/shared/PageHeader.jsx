import React from 'react'

/**
 * Shared <PageHeader /> used by EVERY inner page.
 *
 * Rules:
 * - Transparent background over cosmic hero image with dark gradient overlay (from-black/70).
 * - Eyebrow in accent color.
 * - Title white (without white boxes).
 * - Description in var(--text-muted).
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <header className={`relative w-full rounded-2xl p-6 mb-6 bg-gradient-to-r from-[#fff1f4] to-[#ffe4ea] dark:bg-gradient-to-t dark:from-black/70 dark:via-black/30 dark:to-transparent border border-border overflow-hidden select-none shadow-sm ${className}`}>
      {/* 1. Eyebrow Label: accent color, 12px uppercase, 0.08em tracking */}
      {eyebrow && (
        <span className="block font-body text-label font-semibold uppercase tracking-[0.08em] text-accent mb-2">
          {eyebrow}
        </span>
      )}

      {/* 2. Title Row with Vertically Centered Right-Aligned Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text dark:text-white tracking-tight leading-tight">
          {title}
        </h1>

        {action && (
          <div className="shrink-0 flex items-center gap-2 sm:gap-3 flex-wrap md:flex-nowrap">
            {action}
          </div>
        )}
      </div>

      {/* 3. Subtitle / Description in text-muted */}
      {description && (
        <p className="mt-3 font-body text-body font-normal leading-relaxed text-text-muted max-w-[68ch]">
          {description}
        </p>
      )}
    </header>
  )
}
