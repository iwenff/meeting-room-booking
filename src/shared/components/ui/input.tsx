import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(
    'h-11 w-full min-w-0 rounded-lg border border-border bg-card px-3 text-base placeholder:text-muted-foreground aria-invalid:border-error',
    className,
  )} {...props} />
}
