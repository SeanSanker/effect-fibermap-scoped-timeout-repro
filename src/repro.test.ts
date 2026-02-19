import { describe, expect, it } from "@effect/vitest"
import {
  Context,
  Cron,
  Duration,
  Effect,
  FiberMap,
  Layer,
  Schedule,
  TestClock
} from "effect"

class Svc extends Context.Tag("@repro/Svc")<
  Svc,
  {
    readonly register: (name: string) => Effect.Effect<void>
  }
>() {}

const Live = Layer.scoped(
  Svc,
  Effect.gen(function*() {
    const fibers = yield* FiberMap.make<string>()
    const seen = new Set<string>()

    const register = (name: string) =>
      Effect.gen(function*() {
        if (seen.has(name)) {
          return
        }
        seen.add(name)

        yield* FiberMap.run(
          fibers,
          name,
          Effect.schedule(Effect.void, Schedule.cron(Cron.unsafeParse("0 * * * *"))).pipe(
            Effect.asVoid
          )
        )
      })

    return Svc.of({ register })
  })
).pipe(Layer.extendScope)

describe("FiberMap.run teardown repro", () => {
  it.scoped("works when first tick is reached", () =>
    Effect.gen(function*() {
      const svc = yield* Effect.provide(Svc, Live)
      yield* svc.register("job-a")
      yield* TestClock.adjust(Duration.hours(1))
      expect(1).toBe(1)
    })
  )

  it.scoped("times out during teardown when no tick is reached", () =>
    Effect.gen(function*() {
      const svc = yield* Effect.provide(Svc, Live)
      yield* svc.register("job-b")
      yield* svc.register("job-b")
      expect(1).toBe(1)
    })
  )
})
