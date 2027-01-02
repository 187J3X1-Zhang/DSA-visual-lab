import { useState, useRef, useLayoutEffect, useId } from 'react'
import { glossary } from '../content/glossary'
import { MathFormula } from './MathFormula'
const terms = Object.keys(glossary).sort((a, b) => b.length - a.length)
const pattern = new RegExp('(\\*\\*[^*]+\\*\\*|\\x60[^\\x60]+\\x60|\\$[^$]+\\$|' + terms.join('|') + ')', 'g')
function Term({ name }: { name: string }) {
  const [on, set] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null),
    tip = useRef<HTMLSpanElement>(null),
    id = useId()
  useLayoutEffect(() => {
    if (!on) return
    const place = () => {
      if (!anchor.current || !tip.current) return
      const box = anchor.current.getBoundingClientRect(),
        label = tip.current
      label.style.left = Math.max(8, Math.min(innerWidth - label.offsetWidth - 8, box.left)) + 'px'
      label.style.top =
        (box.bottom + label.offsetHeight + 10 > innerHeight ? box.top - label.offsetHeight - 4 : box.bottom + 4) +
        'px'
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [on])
  return (
    <span className="term">
      <button
        type="button"
        ref={anchor}
        aria-describedby={on ? id : undefined}
        onFocus={() => set(true)}
        onMouseEnter={() => set(true)}
        onMouseLeave={() => set(false)}
        onBlur={() => set(false)}
        aria-expanded={on}
        onClick={() => set(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') set(false)
        }}
      >
        {name}
      </button>
      {on && (
        <span role="tooltip" ref={tip} id={id} onClick={() => set(false)}>
          {glossary[name]}
        </span>
      )}
    </span>
  )
}
export function RichText({ text }: { text: string }) {
  const seen = new Set<string>()
  return (
    <>
      {text.split(pattern).map((s, i) => {
        if (i % 2 === 0) return s
        if (s.startsWith('**')) return <strong key={i}>{s.slice(2, -2)}</strong>
        if (s.startsWith('$')) return <MathFormula key={i} tex={s.slice(1, -1)} />
        if (s.charCodeAt(0) === 96) return <code key={i}>{s.slice(1, -1)}</code>
        if (seen.has(s)) return s
        seen.add(s)
        return <Term key={s + i} name={s} />
      })}
    </>
  )
}
