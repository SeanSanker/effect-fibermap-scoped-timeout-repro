# effect-fibermap-scoped-timeout-repro

Minimal repro for a scoped teardown timeout when using `FiberMap.run` from a `Layer.scoped` service method with a cron schedule that has not reached its first tick.

Tracking issue: https://github.com/Effect-TS/effect/issues/6075

## Versions

- `effect`: `3.19.18`
- `@effect/vitest`: `0.23.13`
- `vitest`: `3.2.4`

## Repro scenario

`src/repro.test.ts` contains two tests:

1. `works when first tick is reached` (passes)
2. `times out during teardown when no tick is reached` (fails)

Both tests use the same service pattern (`Layer.scoped` + `Layer.extendScope` + `FiberMap.run`).
The failing case registers a cron-backed fiber but does not advance the clock to the first cron tick.

## Run

```bash
pnpm install
pnpm test:repro
```

## Expected behavior

`it.scoped` teardown should complete by interrupting/cleaning up the registered fiber, even if the scheduled cron has not reached its first tick.

## Actual behavior

The second test times out during teardown:

- `Test timed out in 3000ms`
- `Hook timed out in 5000ms`

with stack frames in Effect runtime internals (`fiberRuntime.ts`).

## Notes

An equivalent approach using `forkDaemon + FiberMap.set` does not show this teardown timeout in our local tests.
