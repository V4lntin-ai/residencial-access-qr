import { cn } from '@/shared/lib/utils'

interface GlassCardProps {
  variant?: 'default' | 'subtle' | 'high'
  hover?: boolean
  className?: string
  children: React.ReactNode
  onClick?: () => void
  as?: 'div' | 'button' | 'article'
}

export function GlassCard({
  variant = 'default',
  hover = false,
  className,
  children,
  onClick,
  as: Tag = onClick ? 'button' : 'div',
}: GlassCardProps) {
  const variantCls =
    variant === 'high' ? 'glass-high' :
    variant === 'subtle' ? 'glass-subtle' :
    'glass-card'

  return (
    <Tag
      onClick={onClick}
      className={cn(
        'rounded-[1.5rem]',
        variantCls,
        hover && 'transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_36px_rgba(26,28,46,0.12)] cursor-pointer',
        className,
      )}
    >
      {children}
    </Tag>
  )
}
