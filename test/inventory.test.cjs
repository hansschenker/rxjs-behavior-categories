const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const rxjs = require('rxjs')
const operators = require('rxjs/operators')

const document = readFileSync(
  join(__dirname, '..', 'docs', 'RxJS-Behavior-Categories-7.8.2.md'), 'utf8'
)

// Only the primary lists count. Examples in prose and tables may repeat a name.
const index = document.split(/^## /m).find(section => section.startsWith('4 · Complete index'))
const categories = index.split(/^### /m).slice(1).map(section => {
  const [heading, ...lines] = section.split(/\r?\n/)
  const names = lines
    .map(line => line.replace(/^- \*\*.+?\*\* — /, ''))
    .filter(line => /^`\w+`(, `\w+`)*$/.test(line))
    .flatMap(line => line.replaceAll('`', '').split(', '))
  return { id: Number.parseInt(heading, 10), names }
})
const names = categories.flatMap(category => category.names)
const additional = [
  'of', 'from', 'fromEvent', 'fromEventPattern', 'bindCallback', 'bindNodeCallback',
  'defer', 'iif', 'range', 'generate', 'pairs', 'timer', 'interval', 'animationFrames',
  'scheduled', 'using', 'throwError', 'EMPTY', 'NEVER', 'empty', 'never',
  'forkJoin', 'onErrorResumeNextWith', 'connectable'
]

test('The guide contains 13 populated categories with one primary assignment per name', () => {
  assert.deepEqual(categories.map(category => category.id), Array.from({ length: 13 }, (_, i) => i))
  for (const { id, names } of categories) assert.ok(names.length > 0, 'Empty category ' + id)
  const duplicates = names.filter((name, index) => names.indexOf(name) !== index)
  assert.deepEqual(duplicates, [])
})

test('The guide covers 113 RxJS 7.8.2 operator exports and 24 additional root exports', () => {
  assert.equal(require('rxjs/package.json').version, '7.8.2')
  assert.equal(Object.keys(operators).length, 113)
  assert.equal(additional.length, 24)
  for (const name of additional) {
    assert.ok(Object.hasOwn(rxjs, name), 'Missing root export ' + name)
    assert.ok(!Object.hasOwn(operators, name), 'Already counted in rxjs/operators ' + name)
  }
  assert.deepEqual([...names].sort(), [...Object.keys(operators), ...additional].sort())
})
