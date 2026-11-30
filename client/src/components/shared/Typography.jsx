import React from 'react'

/**
 * Global Typography System Components
 * Built on strict rem-based scale and designated font families:
 * - Montserrat: Heading, Display, Outlined Box, Metric Numbers
 * - Inter: Body, Labels, Buttons, Tooltips, Forms
 * - JetBrains Mono: Code, Hashes, Technical Metadata
 */

export function Heading({
  level = 2,
  as,
  className = '',
  children,
  ...props
}) {
  const Component = as || (level === 'display' ? 'h1' : `h${level}`)

  const levelStyles = {
    display: 'font-heading text-display font-extrabold text-white tracking-[-0.01em]',
    1: 'font-heading text-h1 font-bold text-white tracking-normal',
    2: 'font-heading text-h2 font-bold text-white tracking-normal',
    3: 'font-heading text-h3 font-semibold text-white tracking-normal',
  }

  return (
    <Component
      className={`${levelStyles[level] || levelStyles[2]} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

export function Text({
  variant = 'body',
  as = 'p',
  className = '',
  children,
  ...props
}) {
  const Component = as

  const variantStyles = {
    body: 'font-body text-body font-normal text-white/[0.82] leading-[1.6] max-w-[70ch]',
    'body-sm': 'font-body text-body-sm font-normal text-white/[0.68] leading-[1.5]',
    caption: 'font-body text-caption font-normal text-white/[0.68] leading-[1.4]',
  }

  return (
    <Component
      className={`${variantStyles[variant] || variantStyles.body} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

export function Label({
  as: Component = 'span',
  className = '',
  opacity = '70',
  children,
  ...props
}) {
  const opacityClass =
    opacity === '50'
      ? 'text-white/50'
      : opacity === '65'
      ? 'text-white/65'
      : 'text-white/70'

  return (
    <Component
      className={`font-body text-label font-semibold uppercase tracking-[0.08em] ${opacityClass} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

export function Metric({
  value,
  unit,
  className = '',
  children,
  ...props
}) {
  return (
    <div
      className={`flex items-baseline font-heading text-metric font-bold text-white tabular-nums ${className}`}
      {...props}
    >
      <span>{value ?? children}</span>
      {unit && (
        <span className="font-body text-body-sm font-medium text-white/70 ml-1.5 align-baseline">
          {unit}
        </span>
      )}
    </div>
  )
}

export function Mono({
  as: Component = 'code',
  className = '',
  children,
  ...props
}) {
  return (
    <Component
      className={`font-mono text-body-sm font-normal text-white/[0.82] ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

export default {
  Heading,
  Text,
  Label,
  Metric,
  Mono,
}
