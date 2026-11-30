import React from 'react'

/**
 * Shared Table Component
 * Typography: Header cells use label style (Inter 12px uppercase, 0.08em tracking);
 * Body cells 14px (Inter 400); numeric columns right-aligned with tabular figures.
 */
export default function Table({
  headers = [],
  children,
  className = '',
}) {
  return (
    <div className="w-full overflow-x-auto rounded-[12px] border border-border bg-surface shadow-sm">
      <table className={`w-full text-left font-body text-body-sm text-text ${className}`}>
        {headers.length > 0 && (
          <thead className="bg-surface-2/70 border-b border-border font-body text-label uppercase tracking-[0.08em] text-text-muted font-semibold">
            <tr>
              {headers.map((header, idx) => (
                <th
                  key={idx}
                  className={`px-5 py-3.5 ${header.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                >
                  {typeof header === 'object' ? header.label : header}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  )
}

export function TableRow({ children, className = '', onClick }) {
  return (
    <tr
      onClick={onClick}
      className={`transition-colors duration-150 hover:bg-surface-2 ${onClick ? 'cursor-pointer' : ''
        } ${className}`}
    >
      {children}
    </tr>
  )
}

export function TableCell({
  children,
  className = '',
  colSpan,
  align = 'left',
  numeric = false,
}) {
  return (
    <td
      colSpan={colSpan}
      data-align={align}
      data-numeric={numeric}
      className={`px-5 py-3.5 align-middle font-body text-body-sm text-text ${align === 'right' ? 'text-right' : 'text-left'
        } ${numeric ? 'tabular-nums font-mono' : ''} ${className}`}
    >
      {children}
    </td>
  )
}
