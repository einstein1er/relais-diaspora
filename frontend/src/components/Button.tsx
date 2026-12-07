import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soleil'
type Size = 'sm' | 'md' | 'lg'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

const variants: Record<Variant, string> = {
  primary: 'bg-nuit-900 text-white hover:bg-nuit-800 active:bg-nuit-950',
  secondary: 'bg-palme-500 text-white hover:bg-palme-600 active:bg-palme-600',
  soleil: 'bg-soleil-500 text-nuit-950 hover:bg-soleil-400 active:bg-soleil-600',
  outline: 'border border-sable-200 bg-white text-encre-900 hover:border-nuit-900/30 hover:bg-sable-50',
  ghost: 'text-nuit-900 hover:bg-nuit-50',
  danger: 'bg-argile-600 text-white hover:bg-argile-700',
}

const sizes: Record<Size, string> = {
  sm: 'min-h-11 px-3.5 text-sm rounded-xl',
  md: 'min-h-12 px-5 text-[15px] rounded-2xl',
  lg: 'min-h-14 px-6 text-base rounded-2xl',
}

/** Bouton — zones tactiles ≥ 44px, états loading, disabled anti double-clic. */
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className = '', children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : (
        icon
      )}
      {children}
    </button>
  )
})
