# The Thirteen Categories of Reactive Behavior

**RxJS 7.8.2** · [Full analysis and operator index](docs/RxJS-Behavior-Categories-7.8.2.md) · [Virtual-time examples](test/behavior.test.cjs) · [Inventory checks](test/inventory.test.cjs)

A user types a search query, then closes the view before the debounce period ends. Should the last query still be sent? In RxJS, moving a single operator changes the answer.

> Categories organize reactive responsibilities. Strategies express them. Policies govern them. Composition brings them together. Execution reveals their behavior over time.

## One question, two outcomes

The input emits `a` at 0 ms and `b` at 80 ms. A control source emits at 120 ms. With a 100 ms debounce period, `b` would normally arrive at 180 ms.

| Operator order from source to consumer | What the consumer receives at 120 ms |
|---|---|
| `takeUntil(stop$)` → `debounceTime(100)` | The pending `b`, then completion |
| `debounceTime(100)` → `takeUntil(stop$)` | Completion alone |

In the first workflow, the debounce step receives completion and releases the pending value. In the second, the stop signal closes the upstream debounce subscription and discards the pending value. Both use the same two categories. Their order determines which event reaches the debounce step.

## Find the responsibility

Use the primary question to locate an operator. Then look at its other responsibilities. For example, `bufferTime` forms a batch (4) and uses a clock (5) to decide when to release it.

| Part | Categories | What to ask |
|---|---|---|
| Reactive computation | **0** Source creation · **1** Sequence processing · **2** Source coordination · **3** Higher-order computation · **4** Segmentation and grouping | Where do values originate, and how should they be processed or combined? |
| Reactive execution | **5** Timing and rate control · **6** Lifetime and cancellation · **7** Recovery and repetition · **8** Scheduling | When should work run, stop or start again? |
| Connection and distribution | **9** Connection management · **10** Sharing and replay | Who controls the connection, who shares it and what do late subscribers receive? |
| Protocol and observation | **11** Notification conversion · **12** Observation and cleanup | Which notifications become values, and what must be observed or released? |

The [complete guide](docs/RxJS-Behavior-Categories-7.8.2.md) gives each of **137 names** one primary category. It covers all 113 runtime names exported by `rxjs/operators` and 24 additional names from `rxjs`. The count includes aliases and legacy APIs. The examples test selected behaviors.

## How the model fits the Conceptual Foundations

The [Reactive Responsibility Model (CF-08)](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-08.md) identifies seven broad areas. This teaching framework divides them into questions a learner can use when choosing an operator. [The Five Levels of Reactive Computation (CF-11)](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-11.md) then helps the learner turn a choice into a prediction.

| Level | Example |
|---|---|
| Structure | A data source supplies queries. A control source signals that the view has closed. |
| Strategy | Wait for silence and end the workflow when the view closes. |
| Policy | Discard a pending query on close. |
| Parameterization | Use 100 ms of silence and `stop$` as the control source. |
| Observed behavior | With `takeUntil(stop$)` last, the consumer receives only completion at 120 ms. |

## Authors and contributions

[Hans Schenker](https://github.com/hansschenker) proposed extending the original three categories and directed the teaching approach. [ChatGPT](https://chatgpt.com/) by [OpenAI](https://openai.com/) contributed as AI co-author, developing the thirteen-category analysis, mapping the RxJS exports and writing the verification tests.

## Run the checks

Tested with Node.js 24. The lockfile pins RxJS 7.8.2. The examples use virtual time and require no browser or live timers.

```bash
npm ci
npm test
```
