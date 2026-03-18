/**
 * Section Badge Component
 *
 * Visual indicator for section status in AI preview.
 */

import { cn } from '@/lib/utils'

interface SectionBadgeProps {
  /** Type of status to display */
  status: 'generated' | 'needs-input' | 'failed'
  /** Optional custom className */
  className?: string
}

export function SectionBadge({ status, className }: SectionBadgeProps) {
  const variants = {
    generated: {
      label: 'Generated',
      icon: '✓',
      className: 'bg-[#E7F3FF] text-[#0713FA] border-[#0713FA]/30',
    },
    'needs-input': {
      label: 'Needs your input',
      icon: '!',
      className: 'bg-[#FFDFD4]/50 text-gray-800 border-[#FFDFD4]',
    },
    failed: {
      label: 'Failed to generate',
      icon: '✗',
      className: 'bg-red-50 text-red-700 border-red-200',
    },
  }

  const variant = variants[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border',
        variant.className,
        className
      )}
    >
      <span className="text-xs leading-none">{variant.icon}</span>
      {variant.label}
    </span>
  )
}
