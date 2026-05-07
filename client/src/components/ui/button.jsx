import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '../../lib/utils'

const buttonVariants = {
  base:
    'inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ring-offset-surface disabled:pointer-events-none disabled:opacity-50',
  variants: {
    primary: 'bg-accent text-white hover:bg-accentStrong shadow-soft px-4 py-2',
    secondary: 'bg-card text-ink border border-line hover:bg-surfaceStrong px-4 py-2',
    ghost: 'bg-transparent text-ink hover:bg-accentSoft px-4 py-2',
  },
  sizes: {
    sm: 'px-3 py-1.5 text-xs',
    md: '',
  },
}

const Button = React.forwardRef(({ className, variant = 'primary', size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants.base, buttonVariants.variants[variant], size && buttonVariants.sizes[size], className)}
      {...props}
    />
  )
})

Button.displayName = 'Button'

export { Button }
