# RxJS operator behavior by responsibility

**RxJS 7.8.2 · Proposed teaching framework · Category 0 and Categories 1–12**

A query arrives while a search is running. Should it interrupt the search? A pending query is waiting for silence when the user closes the view. Should it still be sent? Both are decisions about time, yet they need different rules.

**Use the category to find the question. Use the policy to predict what happens next. Verify the prediction with a timed example.**

## 1 · Intuition

Start with the learner’s intention. Use one primary category for lookup and add secondary responsibilities where they explain a decision. The numbers are reference points. They imply no execution order or mathematical hierarchy.

| Category | Responsibility | Teaching question | Examples |
|---|---|---|---|
| 0 | **Source creation** | Where do notifications originate? | `of`, `timer` |
| 1 | **Sequence processing** | What should we do with the values of one sequence? | `map`, `filter`, `scan` |
| 2 | **Source coordination** | How should sources supplied together contribute to the result? | `combineLatest`, `zip`, `withLatestFrom` |
| 3 | **Higher-order computation** | Which inner subscriptions should run, and what if more work arrives? | `switchMap`, `concatMap` |
| 4 | **Segmentation and grouping** | Which values belong together? | `bufferTime`, `window`, `groupBy` |
| 5 | **Timing and rate control** | When is a value eligible for delivery, and how is time measured? | `debounceTime`, `sample` |
| 6 | **Lifetime and cancellation** | What ends this subscription or branch? | `take`, `takeUntil` |
| 7 | **Recovery and repetition** | What happens after error or normal completion? | `retry`, `repeat`, `catchError` |
| 8 | **Scheduling** | Which scheduler controls subscription or delivery? | `subscribeOn`, `observeOn` |
| 9 | **Connection management** | Who connects a producer and who can disconnect it? | `connectable`, `connect`, `refCount` |
| 10 | **Sharing and replay** | Who shares an execution and what can a late subscriber receive? | `share`, `shareReplay` |
| 11 | **Notification conversion** | Should a notification itself travel as a value? | `materialize`, `dematerialize` |
| 12 | **Observation and cleanup** | What should be observed or released as the workflow runs and ends? | `tap`, `finalize` |

**The algebra behind the first three categories.** Category 1 includes functorial mapping, Category 2 includes applicative-style combinations and Category 3 includes bind-like projections. Those mathematical ideas motivate the first three categories. Laws such as associativity require a separate argument. Category 0 supplies starting points, including source factories and constants. Calling `subscribe()` is the act of activation at the consumer boundary.

**How to teach the progression.** Begin with one sequence, several supplied sources and dynamically activated inner sources. Add segmentation, timing and lifetime as soon as a learner asks which values belong together, when they may leave, or when the workflow must stop. Use the remaining categories when handling failure, scheduling work, sharing an execution or observing the notification protocol.

## 2 · Specification

### One primary question, several responsibilities

In the first two rows, `loadUser` is a function that takes an ID and returns an Observable of user data. The difference is who subscribes to that Observable.

| Expression | Primary category | Other responsibilities | What to notice |
|---|---|---|---|
| `map(loadUser)` | 1 · Sequence processing | Higher-order output | The inner Observable travels as a value. This step never subscribes to it. |
| `switchMap(loadUser)` | 3 · Higher-order computation | 6 · Lifetime | A new ID closes the previous inner subscription. Outer completion waits for the active inner to finish. |
| `bufferTime(1000)` | 4 · Segmentation | 5 · Timing | The batch is the result. A clock supplies its boundary. |
| `takeUntil(stop$)` | 6 · Lifetime | 2 · Source coordination | The second source supplies a stop signal. Its value never enters the output. |
| `timeout({ first: 1000 })` | 5 · Timing | 6 · Lifetime, 7 · Recovery if configured | The first value has a deadline. The default timeout errors. A configured fallback can replace the source. |
| `shareReplay({ bufferSize: 1, refCount: true })` | 10 · Sharing and replay | 9 · Connection, 6 · Lifetime | A late subscriber can receive the latest value. When the last subscriber leaves a still-active shared source, the upstream subscription closes. |

### A repeatable way to explain an operator

| Question | Example using `debounceTime(100)` |
|---|---|
| What flows and what provides control? | Source values flow. The scheduler supplies the clock. |
| What state must be remembered? | The latest pending value and the time of the latest arrival. |
| What happens on a new value? | Replace the pending value and move the end of the silence period. |
| What can trigger output? | A full 100 ms of silence, or normal completion while a value is pending. |
| What do error and cancellation do? | An error discards the pending value and propagates. Unsubscription discards it and tears down scheduled work without sending a terminal notification. |
| Who owns the state? | Each subscription has its own state unless the debounced execution is shared. |
| How can we verify it? | Check the output times, terminal notifications and subscription intervals. |

## 3 · Verification through operator order

A search input emits `a` at 0 ms and `b` at 80 ms. A separate control source emits at 120 ms. The required silence is 100 ms. Each test starts at 0 ms with its own subscription. The input would otherwise remain open.

| Order from source to consumer | At 120 ms | Explanation |
|---|---|---|
| `takeUntil(stop$)` → `debounceTime(100)` | `b`, then complete | The stop signal causes `takeUntil` to send completion downstream. The debounce step delivers its pending value before forwarding completion. |
| `debounceTime(100)` → `takeUntil(stop$)` | Complete only | The stop signal completes the result and tears down the upstream debounce subscription. Its pending value is discarded. |

Both workflows use Categories 5 and 6. Both release the source at 120 ms. **Where the stop condition sits determines whether the pending query is delivered.**

Now replace the stop emission at 120 ms with one of these events. Change only one event per run.

| Event at 120 ms | Result |
|---|---|
| The control source completes without emitting. | The input remains active. After 100 ms of silence, `b` arrives at 180 ms. |
| The data source completes. | The pending `b` is delivered, then the consumer receives completion. |
| The data source errors. | The pending `b` is discarded and the error reaches the consumer. |
| The consumer unsubscribes. | The pending `b` is discarded. The consumer receives no terminal notification. |

### What changes when the execution is shared?

Consider a separate source that emits `a` at 0 ms, `b` at 80 ms and would emit `c` at 200 ms. Apply `shareReplay({ bufferSize: 1, refCount: true })`. The source stays open until all subscribers leave.

| Subscriber | Subscribed | Unsubscribed | Received |
|---|---|---|---|
| First | 0 ms | 120 ms | `a` at 0 ms, `b` at 80 ms |
| Second | 100 ms | 150 ms | Replayed `b` at 100 ms |

Both subscribers use the same source subscription. The first departure leaves the second subscriber connected. The last departure at 150 ms closes the source subscription before `c` can arrive. Category 10 explains the replay, Category 9 explains the shared connection and Category 6 explains its lifetime.

## 4 · Complete index for the declared scope

The index covers **113 named runtime exports from `rxjs/operators`**, plus **24 additional names from `rxjs`**. Each name appears once in the index. The additional names are the 21 Category 0 starting points, `forkJoin`, `onErrorResumeNextWith` and `connectable`.

This is a count of names. It includes legacy APIs and aliases such as `flatMap` and `mergeMap`. Some names have different call forms at different import paths. For example, `zip` from `rxjs` takes inputs directly. The legacy `zip` from `rxjs/operators` is pipeable. Prefer `zipWith` for that role in new code. The index covers the operator entry point and selected root exports, excluding classes, type declarations, test utilities and separate integrations such as Ajax and WebSocket. Assigning a name to a category does not verify every overload or runtime behavior.

### 0 · Source creation

Use a factory, adapt an external source, or specify an initial sequence. `of(value)` lifts one value. `EMPTY` completes immediately and `NEVER` stays silent.

- **Values and adapters** — `of`, `from`, `fromEvent`, `fromEventPattern`, `bindCallback`, `bindNodeCallback`
- **Factories and sequences** — `defer`, `iif`, `range`, `generate`, `pairs`
- **Clock and scheduler** — `timer`, `interval`, `animationFrames`, `scheduled`
- **Resources, errors and silent sources** — `using`, `throwError`, `EMPTY`, `NEVER`, `empty`, `never`

*CF-08 alignment — Source Creation*

### 1 · Sequence processing

Project, select, remember, aggregate or answer a question. A running total uses `scan`. A final total uses `reduce` and needs completion. Some queries can end early.

- **Projection** — `map`, `mapTo`, `pluck`
- **Selection and distinctness** — `filter`, `distinct`, `distinctUntilChanged`, `distinctUntilKeyChanged`
- **Skipping and suppression** — `skip`, `skipLast`, `skipUntil`, `skipWhile`, `ignoreElements`
- **Sequence boundaries** — `startWith`, `endWith`
- **Memory and aggregation** — `pairwise`, `scan`, `reduce`, `count`, `max`, `min`, `toArray`
- **Queries and positional selection** — `every`, `find`, `findIndex`, `isEmpty`, `first`, `last`, `single`, `elementAt`, `takeLast`
- **Empty input** — `defaultIfEmpty`, `throwIfEmpty`

*CF-08 alignment — Sequence*

### 2 · Source coordination

Choose a trigger, a pairing rule or an order of subscription. With `withLatestFrom`, a secondary emission updates memory. Only the primary can trigger output, once every secondary has emitted.

- **Merge and sequence** — `merge`, `mergeWith`, `concat`, `concatWith`
- **Latest or paired values** — `combineLatest`, `combineLatestWith`, `zip`, `zipWith`, `withLatestFrom`
- **Race, compare or wait for final values** — `race`, `raceWith`, `sequenceEqual`, `forkJoin`

*CF-08 alignment — Source Coordination*

### 3 · Higher-order computation

Allow overlap, queue, switch to the latest or ignore arrivals while busy. Higher-order joins can also collect inner sources before subscribing. `expand` recursively projects results.

- **Allow overlap** — `mergeMap`, `flatMap`, `mergeMapTo`, `mergeAll`
- **Queue** — `concatMap`, `concatMapTo`, `concatAll`
- **Use the latest** — `switchMap`, `switchMapTo`, `switchAll`
- **Ignore while busy** — `exhaustMap`, `exhaustAll`, `exhaust`
- **Accumulate or recurse** — `mergeScan`, `switchScan`, `expand`
- **Join inner sources** — `combineLatestAll`, `combineAll`, `zipAll`

*CF-08 alignment — Execution and Source Coordination*

### 4 · Segmentation and grouping

A buffer emits a batch as an array. A window emits a stream for a segment. `groupBy` creates streams by key. `partition` returns two outputs selected by a predicate.

- **Batches of values** — `buffer`, `bufferCount`, `bufferTime`, `bufferToggle`, `bufferWhen`
- **Windows of values** — `window`, `windowCount`, `windowTime`, `windowToggle`, `windowWhen`
- **By key or predicate** — `groupBy`, `partition`

*CF-08 alignment — Sequence*

### 5 · Timing and rate control

Use a clock or a control source to delay, sample, suppress or enforce a deadline. `timestamp` and `timeInterval` measure time without suppressing values.

- **Silence, trailing values and throttling** — `debounce`, `debounceTime`, `audit`, `auditTime`, `throttle`, `throttleTime`
- **Sampling and delay** — `sample`, `sampleTime`, `delay`, `delayWhen`
- **Measurement and deadlines** — `timeInterval`, `timestamp`, `timeout`, `timeoutWith`

*CF-08 alignment — Execution*

### 6 · Lifetime and cancellation

End at a count, at a predicate boundary or on a control emission. `takeUntil(stop$)` completes its output on the first stop value. Completion of a silent stop source has no such effect.

`take`, `takeWhile`, `takeUntil`

*CF-08 alignment — Lifetime*

### 7 · Recovery and repetition

Retry after an error, repeat after completion, replace a failed source or continue to another source. An explicit unsubscribe triggers neither retry nor repeat by itself.

- **Handle failure** — `catchError`, `retry`, `retryWhen`
- **Repeat on completion** — `repeat`, `repeatWhen`
- **Continue to other sources** — `onErrorResumeNext`, `onErrorResumeNextWith`

*CF-08 alignment — Lifetime*

### 8 · Scheduling

`subscribeOn` schedules the subscription to its upstream. `observeOn` reschedules downstream notifications. The producer can have its own schedule.

`subscribeOn`, `observeOn`

*CF-08 alignment — Execution*

### 9 · Connection management

A connectable source exposes a connection that can be started explicitly. `refCount` ties a connection to subscriber presence. `connect` shares a source within a selector.

- **Connection control** — `connectable`, `connect`, `refCount`
- **Multicast and publish APIs** — `multicast`, `publish`, `publishBehavior`, `publishLast`, `publishReplay`

*CF-08 alignment — Connection*

### 10 · Sharing and replay

`share()` multicasts a live execution. `shareReplay` can also replay buffered values. State the buffer, reset and disconnection policies when describing a shared workflow.

`share`, `shareReplay`

*CF-08 alignment — Distribution*

### 11 · Notification conversion

`materialize` represents next, error and complete as values. The representation of a terminal event is followed by completion. `dematerialize` turns notification values back into notifications.

`materialize`, `dematerialize`

*CF-08 alignment — Protocol across areas*

### 12 · Observation and cleanup

`tap` can observe notifications and lifecycle events. `finalize` runs on teardown after completion, error or unsubscription. Placement determines which subscription it observes.

`tap`, `finalize`

*CF-08 alignment — Observation across areas*

## 5 · Sources and scope of verification

- [CF-08 · Reactive Responsibility Model](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-08.md) supplies the seven broad areas. Categories 11 and 12 make its two cross-cutting concerns explicit for teaching.
- [CF-11 · The Five Levels of Reactive Computation](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-11.md) connects structure, strategy, policy, parameterization and observed behavior.
- [RxJS 7.8.2 operator exports](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/operators/index.ts) and [root exports](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/index.ts) specify the public names. The grouping here is a teaching proposal.
- [Implementation of debounceTime](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/internal/operators/debounceTime.ts) and [implementation of takeUntil](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/internal/operators/takeUntil.ts) explain the two outcomes.

[Inventory checks](../test/inventory.test.cjs) compare the index with the installed RxJS 7.8.2 runtime. The [virtual-time tests](../test/behavior.test.cjs) cover the two operator orders, completion, failure, cancellation, a silent control source and replay with two overlapping subscribers. The tests verify these examples and the names in the index. Other operator behaviors remain outside the test scope.

### Read the virtual-time tests

From the repository root, install the pinned dependencies with `npm ci`, then run `npm test`. In the marble strings, `|` means completion, `#` means error, `^` marks subscription and `!` marks unsubscription. Parentheses group events at one instant. In run mode each value advances the diagram by one millisecond, so `a 79ms b` places `b` at 80 ms.

```js
// In TestScheduler.run, the data and control sources start at 0 ms.
const input$ = cold('a 79ms b')
const stop$ = cold('120ms s')

expectObservable(input$.pipe(takeUntil(stop$), debounceTime(100)))
  .toBe('120ms (b|)')

expectObservable(input$.pipe(debounceTime(100), takeUntil(stop$)))
  .toBe('120ms |')
```
