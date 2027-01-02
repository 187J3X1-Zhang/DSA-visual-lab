import { useEffect, useState } from 'react'
import { read, save } from '../../app/router'
import type { Quiz, Frame } from '../../lesson/types'
const speeds = [0.5, 1, 2, 4]
export function useTracePlayer(
  steps: Frame[],
  start: number,
  quizzes: Quiz[],
  predict: boolean,
  focus: () => void,
) {
  const [index, setIndex] = useState(start),
    [playing, play] = useState(false),
    [jumping, jump] = useState(true)
  const [speed, rate] = useState(() => {
    const v = read('speed', 1)
    return speeds.includes(v) ? v : 1
  })
  const [ask, show] = useState<number | null>(null),
    [answered, answer] = useState<number[]>([])
  const last = steps.length - 1
  const keys = steps.flatMap((s, i) => (s.event ? [i] : []))
  const marked = keys.filter((i) => i > 0 && i < last)
  const first = marked[0] ?? Math.max(1, Math.floor(last / 3)),
    second =
      marked.find((i) => i > first && i >= last * 0.6) ??
      Math.min(last, Math.max(first + 1, Math.ceil(last * 0.75)))
  const stops = [first, second]
  function setSpeed(v: number) {
    rate(v)
    save('speed', v)
  }
  function seek(to: number, skip = true, auto = false) {
    const target = Math.max(0, Math.min(last, to))
    if (!auto) play(false)
    if (!skip && predict && target === index + 1) {
      const q = stops.findIndex((k, i) => k === target && !answered.includes(i))
      if (q >= 0) {
        show(q)
        play(false)
        return
      }
    }
    show(null)
    jump(skip || Math.abs(target - index) !== 1)
    setIndex(target)
    if (target === last) play(false)
  }
  function resolve() {
    if (ask !== null) {
      answer((prev) => [...prev, ask])
      show(null)
      seek(index + 1, true)
    }
  }
  function reset(to = 0) {
    answer([])
    show(null)
    play(false)
    jump(true)
    setIndex(to)
  }
  function toggle() {
    if (playing) {
      play(false)
      return
    }
    if (index === last) reset()
    if (last) play(true)
  }
  function key(dir: number) {
    const seq = dir === 1 ? keys : [...keys].reverse()
    seek(seq.find((i) => dir * (i - index) > 0) ?? (dir === 1 ? last : 0))
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => seek(index + 1, false, true), 1000 / speed)
    return () => clearTimeout(timer)
  }, [index, playing, speed, predict, steps])
  useEffect(() => {
    const hidden = () => {
      if (document.hidden || document.querySelector('dialog[open]')) play(false)
    }
    document.addEventListener('visibilitychange', hidden)
    const observer = new MutationObserver(hidden)
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open'] })
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        document.querySelector('dialog[open], [role=listbox]')
      )
        return
      const t = e.target as Element
      if (
        t.closest?.('textarea,select,input,[contenteditable=true],[role=slider]') ||
        (e.key === ' ' && t.closest?.('button,a,summary,[role=button]'))
      )
        return
      const k = e.key.toLowerCase()
      const rect = document.querySelector('[data-player]')?.getBoundingClientRect()
      if (k !== 'f' && (!rect || rect.bottom < 48 || rect.top > innerHeight)) return
      if (k === ' ') {
        if (!e.repeat) toggle()
      } else if (k === 'arrowleft' || k === 'arrowright') {
        const dir = k === 'arrowright' ? 1 : -1
        if (e.shiftKey) key(dir)
        else seek(index + dir, false)
      } else if (k === 'home') seek(0)
      else if (k === 'end') seek(last)
      else if (k === 'r') reset()
      else if (k === 'f') focus()
      else if (/^[1234]$/.test(k)) setSpeed(speeds[+k - 1])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  })
  return {
    step: steps[index],
    steps,
    last,
    index,
    playing,
    speed,
    speeds,
    setSpeed,
    seek,
    reset,
    key,
    toggle,
    keys,
    jumping,
    quiz: ask === null ? null : quizzes[ask],
    resolve,
    pause: () => play(false),
  }
}
export type Player = ReturnType<typeof useTracePlayer>
