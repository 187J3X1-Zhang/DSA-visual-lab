import { useRef, useEffect, useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { ChevronDown, Check, X } from 'lucide-react'
export function IconButton({
  label,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" className="icon" data-tip={label} aria-label={label} {...props}>
      {children}
    </button>
  )
}
export function Modal({
  close,
  title,
  children,
  kind = '',
}: {
  close: () => void
  title: string
  children: ReactNode
  kind?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'modal ' + kind}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal-body">
        <div className="between">
          <h3>{title}</h3>
          <IconButton label="关闭" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Select({
  name,
  items,
  value,
  onChange,
}: {
  name: string
  items: { id: string; label: string; hint?: string }[]
  value: string
  onChange: (i: string) => void
}) {
  const [open, setOpen] = useState(false),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const handle = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handle)
    return () => document.removeEventListener('pointerdown', handle)
  }, [open])
  return (
    <div
      ref={ref}
      className="select"
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          setOpen(false)
          ref.current?.querySelector('button')?.focus()
        }
        if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault()
          setOpen(true)
          requestAnimationFrame(() => {
            const a = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role=option]') ?? [])
            a[
              (a.indexOf(document.activeElement as HTMLButtonElement) +
                (e.key === 'ArrowDown' ? 1 : -1) +
                a.length) %
                a.length
            ]?.focus()
          })
        }
      }}
    >
      <button
        className="select-trigger"
        aria-label={name}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>{items.find((i) => i.id === value)?.label ?? value}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="options" role="listbox" aria-label={name}>
          {items.map((item) => (
            <button
              key={item.id}
              role="option"
              aria-selected={item.id === value}
              onClick={() => {
                onChange(item.id)
                setOpen(false)
                ref.current?.querySelector('button')?.focus()
              }}
            >
              <span>
                {item.label}
                {item.hint && <small>{item.hint}</small>}
              </span>
              {item.id === value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Segmented({
  items,
  value,
  onChange,
}: {
  items: Record<string, string>
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="segment">
      {Object.entries(items).map(([k, v]) => (
        <button key={k} aria-pressed={value === k} onClick={() => onChange(k)}>
          {v}
        </button>
      ))}
    </div>
  )
}
