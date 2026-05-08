import React from 'react'

/**
 * Renders text with basic markdown-like formatting.
 * Supports: **bold**, *italic*, paragraphs (double newline).
 * When boxed=true, each paragraph is wrapped in a soft card.
 */
export function RichText({
  children,
  className,
  style,
  boxed,
}: {
  children: string
  className?: string
  style?: React.CSSProperties
  boxed?: boolean
}) {
  const paragraphs = children.split(/\n\n+/)

  return (
    <div className={className} style={style}>
      {paragraphs.map((para, i) => {
        const trimmed = para.trim()
        if (!trimmed) return null

        const lines = trimmed.split('\n')

        const inner = lines.map((line, j) => (
          <React.Fragment key={j}>
            {j > 0 && <br />}
            <InlineFormat text={line} />
          </React.Fragment>
        ))

        if (boxed) {
          return (
            <div
              key={i}
              style={{
                backgroundColor: '#F9FAFB',
                borderRadius: 12,
                padding: '12px 14px',
                marginBottom: 10,
                border: '1px solid #F0F0F3',
              }}
            >
              <p style={{ margin: 0 }}>{inner}</p>
            </div>
          )
        }

        return (
          <p key={i} style={{ margin: i === 0 ? '0 0 14px' : '14px 0' }}>
            {inner}
          </p>
        )
      })}
    </div>
  )
}

// ============================================================================
// InfoBadge — the colored inline badge for filled (green) or missing (red) values
// ============================================================================

export interface InfoBadgeProps {
  /** The text to display (always rendered UPPERCASE) */
  children: string
  /** 'filled' = green, 'missing' = red */
  variant: 'filled' | 'missing'
  /** If provided, badge becomes clickable (cursor pointer, hover effect) */
  onClick?: () => void
}

const BADGE_STYLES = {
  filled: {
    backgroundColor: '#F0FDF4',
    color: '#15803D',
    border: '1px solid #BBF7D0',
  },
  missing: {
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    border: '1px solid #FECACA',
  },
} as const

export function InfoBadge({ children, variant, onClick }: InfoBadgeProps) {
  const colors = BADGE_STYLES[variant]
  return (
    <span
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick() } : undefined}
      style={{
        display: 'inline',
        ...colors,
        fontWeight: 700,
        padding: '2px 8px',
        borderRadius: 6,
        fontSize: '0.92em',
        lineHeight: 1.6,
        whiteSpace: 'nowrap' as const,
        textTransform: 'uppercase' as const,
        letterSpacing: '0.03em',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'opacity 0.15s ease',
      }}
      onMouseEnter={onClick ? (e) => { (e.currentTarget as HTMLElement).style.opacity = '0.8' } : undefined}
      onMouseLeave={onClick ? (e) => { (e.currentTarget as HTMLElement).style.opacity = '1' } : undefined}
    >
      {children.toUpperCase()}
    </span>
  )
}


// ============================================================================
// Legacy PlaceholderBadge (used by InlineFormat for [BRACKET] detection in RichText)
// ============================================================================

/** Renders a [PLACEHOLDER] token as a red missing badge */
function PlaceholderBadge({ text }: { text: string }) {
  // Strip everything after " - " (examples like "e.g., 3:00 PM")
  // Then convert YOUR_WIFI_NETWORK → YOUR WIFI NETWORK
  const readable = text
    .replace(/\s*[-–—]\s*e\.?g\.?[,.]?\s*.*/i, '')
    .replace(/\s*[-–—]\s*".*/i, '')
    .replace(/\s*[-–—]\s+.*/, '')
    .replace(/_/g, ' ')
    .trim()
  return <InfoBadge variant="missing">{readable}</InfoBadge>
}

/**
 * Wraps any [UPPER_SNAKE_CASE] placeholders in a highlighted badge.
 * Pass plain text or React nodes; returns nodes with badges injected.
 */
export function highlightPlaceholders(text: string): React.ReactNode[] {
  const regex = /\[([A-Z][A-Z0-9_]+(?:\s*[-–—]\s*[^\]]+)?)\]/g
  const parts: React.ReactNode[] = []
  let lastIdx = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(<React.Fragment key={key++}>{text.slice(lastIdx, match.index)}</React.Fragment>)
    }
    parts.push(<PlaceholderBadge key={key++} text={match[1]} />)
    lastIdx = regex.lastIndex
  }

  if (lastIdx < text.length) {
    parts.push(<React.Fragment key={key++}>{text.slice(lastIdx)}</React.Fragment>)
  }

  return parts
}

function InlineFormat({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  let remaining = text
  let key = 0

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/)
    const italicMatch = remaining.match(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/)
    const placeholderMatch = remaining.match(/\[([A-Z][A-Z0-9_]+(?:\s*[-–—]\s*[^\]]+)?)\]/)

    const boldIdx = boldMatch ? remaining.indexOf(boldMatch[0]) : -1
    const italicIdx = italicMatch ? remaining.indexOf(italicMatch[0]) : -1
    const placeholderIdx = placeholderMatch ? remaining.indexOf(placeholderMatch[0]) : -1

    if (boldIdx === -1 && italicIdx === -1 && placeholderIdx === -1) {
      parts.push(<React.Fragment key={key++}>{remaining}</React.Fragment>)
      break
    }

    // Find which match comes first
    const candidates = [
      { type: 'bold', idx: boldIdx },
      { type: 'italic', idx: italicIdx },
      { type: 'placeholder', idx: placeholderIdx },
    ].filter(c => c.idx !== -1).sort((a, b) => a.idx - b.idx)

    if (candidates.length === 0) {
      parts.push(<React.Fragment key={key++}>{remaining}</React.Fragment>)
      break
    }

    const first = candidates[0]

    if (first.type === 'bold' && boldMatch) {
      if (boldIdx > 0) {
        parts.push(<React.Fragment key={key++}>{remaining.slice(0, boldIdx)}</React.Fragment>)
      }
      parts.push(<strong key={key++} style={{ fontWeight: 700, color: '#111827' }}>{boldMatch[1]}</strong>)
      remaining = remaining.slice(boldIdx + boldMatch[0].length)
    } else if (first.type === 'italic' && italicMatch) {
      if (italicIdx > 0) {
        parts.push(<React.Fragment key={key++}>{remaining.slice(0, italicIdx)}</React.Fragment>)
      }
      parts.push(<em key={key++}>{italicMatch[1]}</em>)
      remaining = remaining.slice(italicIdx + italicMatch[0].length)
    } else if (first.type === 'placeholder' && placeholderMatch) {
      if (placeholderIdx > 0) {
        parts.push(<React.Fragment key={key++}>{remaining.slice(0, placeholderIdx)}</React.Fragment>)
      }
      parts.push(<PlaceholderBadge key={key++} text={placeholderMatch[1]} />)
      remaining = remaining.slice(placeholderIdx + placeholderMatch[0].length)
    } else {
      parts.push(<React.Fragment key={key++}>{remaining}</React.Fragment>)
      break
    }
  }

  return <>{parts}</>
}
