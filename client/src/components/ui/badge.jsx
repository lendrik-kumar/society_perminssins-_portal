import * as React from 'react'
import { cn } from '../../lib/utils'

const badgeVariants = {
  base: 'inline-flex items-center rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide',
  variants: {
    neutral: 'bg-surface text-ink',
    accent: 'bg-accentSoft text-ink',
  },
}

const Badge = React.forwardRef(({ className, variant = 'neutral', ...props }, ref) => (
  <span ref={ref} className={cn(badgeVariants.base, badgeVariants.variants[variant], className)} {...props} />
))

Badge.displayName = 'Badge'

export { Badge }
