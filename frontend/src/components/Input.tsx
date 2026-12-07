import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'

interface FieldProps {
  label?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  htmlFor?: string
}

/** Label + erreur liée (aria-describedby) + hint. */
export function Field({ label, error, hint, required, children, htmlFor }: FieldProps) {
  const descId = useId()
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-bold text-encre-900">
          {label}
          {required && <span className="ml-0.5 text-argile-500" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p id={descId} className="text-xs text-encre-600">{hint}</p>}
      {error && (
        <p id={descId} role="alert" className="text-xs font-semibold text-argile-600">
          {error}
        </p>
      )}
    </div>
  )
}

const inputBase =
  'w-full min-h-12 rounded-2xl border bg-white px-4 text-[15px] text-encre-900 placeholder:text-encre-400 transition-colors focus:border-nuit-900 focus:outline-none focus:ring-2 focus:ring-nuit-900/10 disabled:bg-sable-100'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, id, className = '', required, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <input
        ref={ref}
        id={inputId}
        size={1}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${inputId}-desc` : undefined}
        className={`${inputBase} ${error ? 'border-argile-500' : 'border-sable-200'} ${className}`}
        {...rest}
      />
    </Field>
  )
})

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, className = '', required, rows = 4, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        required={required}
        aria-invalid={!!error}
        className={`${inputBase} resize-y py-3 ${error ? 'border-argile-500' : 'border-sable-200'} ${className}`}
        {...rest}
      />
    </Field>
  )
})

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  hint?: string
  options: { value: string; label: string }[]
  placeholder?: string
}

export function Select({ label, error, hint, id, options, placeholder, required, className = '', ...rest }: SelectProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <select
        id={inputId}
        required={required}
        aria-invalid={!!error}
        className={`${inputBase} ${error ? 'border-argile-500' : 'border-sable-200'} ${className}`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  )
}
