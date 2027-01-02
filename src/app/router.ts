import { CURRICULUM } from '../content/curriculum'
export const buildHref = (chapter = '', lesson = '', query = '') =>
  '#/' + chapter + (lesson ? '/' + lesson : '') + (query ? '?' + query : '')
export function parseRoute(hash = location.hash) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [id, lesson] = path.split('/')
  const chapter = CURRICULUM.find((c) => c.id === id)
  const active = chapter?.algorithms.find((a) => a.id === lesson)
  return { id, chapter, active, query }
}
export const navigate = (chapter = '', lesson = '') => {
  location.hash = buildHref(chapter, lesson)
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('dsa-lab:' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, v: unknown) {
  try {
    localStorage.setItem('dsa-lab:' + key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
