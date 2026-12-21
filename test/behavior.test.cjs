const assert = require('node:assert/strict')
const { test } = require('node:test')
const { debounceTime, shareReplay, takeUntil } = require('rxjs')
const { TestScheduler } = require('rxjs/testing')

const run = scenario =>
  new TestScheduler((actual, expected) => assert.deepEqual(actual, expected)).run(scenario)

test('Stopping before debounce delivers the pending value, stopping after it discards the value', () => {
  run(({ cold, expectObservable, expectSubscriptions }) => {
    const input$ = cold('a 79ms b')
    const stop$ = cold('120ms s')

    expectObservable(input$.pipe(takeUntil(stop$), debounceTime(100)))
      .toBe('120ms (b|)')

    expectObservable(input$.pipe(debounceTime(100), takeUntil(stop$)))
      .toBe('120ms |')

    expectSubscriptions(input$.subscriptions).toBe(['^ 119ms !', '^ 119ms !'])
    expectSubscriptions(stop$.subscriptions).toBe(['^ 119ms !', '^ 119ms !'])
  })
})

test('Source completion delivers the pending value immediately', () => {
  run(({ cold, expectObservable }) => {
    const input$ = cold('a 79ms b 39ms |')
    expectObservable(input$.pipe(debounceTime(100))).toBe('120ms (b|)')
  })
})

test('A source error discards the pending value and propagates', () => {
  run(({ cold, expectObservable }) => {
    const input$ = cold('a 79ms b 39ms #')
    expectObservable(input$.pipe(debounceTime(100))).toBe('120ms #')
  })
})

test('Unsubscribing discards the pending value without a terminal notification', () => {
  run(({ cold, expectObservable, expectSubscriptions }) => {
    const input$ = cold('a 79ms b')
    expectObservable(input$.pipe(debounceTime(100)), '^ 119ms !').toBe('')
    expectSubscriptions(input$.subscriptions).toBe('^ 119ms !')
  })
})

test('A control source that completes silently leaves the input active in both orders', () => {
  run(({ cold, expectObservable, expectSubscriptions }) => {
    const input$ = cold('a 79ms b 149ms |')
    const stop$ = cold('120ms |')
    expectObservable(input$.pipe(takeUntil(stop$), debounceTime(100)))
      .toBe('180ms b 49ms |')
    expectObservable(input$.pipe(debounceTime(100), takeUntil(stop$)))
      .toBe('180ms b 49ms |')
    expectSubscriptions(input$.subscriptions).toBe(['^ 229ms !', '^ 229ms !'])
    expectSubscriptions(stop$.subscriptions).toBe(['^ 119ms !', '^ 119ms !'])
  })
})

test('Replay supplies the latest value and the last departure closes the active source', () => {
  run(({ cold, expectObservable, expectSubscriptions }) => {
    const source$ = cold('a 79ms b 119ms c')
    const shared$ = source$.pipe(shareReplay({ bufferSize: 1, refCount: true }))

    expectObservable(shared$, '^ 119ms !').toBe('a 79ms b')
    expectObservable(shared$, '100ms ^ 49ms !').toBe('100ms b')
    expectSubscriptions(source$.subscriptions).toBe('^ 149ms !')
  })
})
