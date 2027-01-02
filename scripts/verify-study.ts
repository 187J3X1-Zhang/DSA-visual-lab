// Adapted from Casie-Liu, DSA-visual-lab PR #1 (653bb60).
import assert from 'node:assert/strict'
import { CURRICULUM } from '../src/content/curriculum'
import { lessons, routeFor, searchLessons } from '../src/app/study'

assert.equal(new Set(lessons.map((a) => a.id)).size, lessons.length)
assert.deepEqual(searchLessons('  '), lessons)
for (const chapter of CURRICULUM) {
  const expected = lessons.filter((a) => a.chapterId === chapter.id)
  for (const query of [String(chapter.number), chapter.id, '第' + chapter.number + '章']) {
    assert.deepEqual(
      searchLessons(query).map((a) => a.id),
      expected.map((a) => a.id),
      query,
    )
  }
  for (const a of expected) {
    assert.equal(routeFor(a), '#/' + chapter.id + '/' + a.id)
    assert.ok(searchLessons(a.title).includes(a), a.title)
  }
}
for (const [query, id] of [
  ['BM', 'boyer-moore'],
  ['13 ｋｍｐ', 'kmp-match'],
  ['跳表', 'skip-list'],
  ['红黑树', 'red-black'],
  ['06 Fibonacci', 'avl-fib-proof'],
]) {
  assert.equal(searchLessons(query)[0]?.id, id, query)
}
assert.equal(searchLessons('06 KMP').length, 0)
console.log('Checked study navigation and search for ' + lessons.length + ' lessons.')
