# Controlled Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the monorepo in small verified slices with identical behavior.

**Architecture:** One slice per task, bottom-up (utils, hooks, api package, apps/api, web/mobile). Each slice is planned in detail just before it starts, because later code depends on earlier changes. Slice 1 is fully specified below.

**Tech Stack:** pnpm, TypeScript, Vitest, ESLint, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-08-controlled-refactor-design.md`

## Global Constraints

- Behavior is frozen; existing tests pass unchanged.
- One slice per commit, Conventional Commit subject.
- Run only the affected workspace tests with one worker, never in parallel, never the full suite.
- Merge similar functions only after asking: will they diverge, and how hard is splitting them back?
- Files stay under about 200 lines; short JSDoc on touched exports; inline comments at most 3 lines.
- Out of scope: `apps/mobile/components/ui/*`.

---

### Task 1: `getPlayerWithHighestScore` single-pass maximum

**Files:**

- Modify: `packages/utils/src/gameUtils/playersScoreCalculationHelpers.ts` (function near the end of the file)
- Test: `packages/utils/tests/gameUtils/playersScoreCalculationHelpers.test.ts` (existing, unchanged)

**Interfaces:**

- Produces: `getPlayerWithHighestScore(playersScores, roundPlayer, shouldRoundScore?, pointsType?) => PlayerScore | undefined` (private, signature unchanged). On equal scores the first player in input order wins, as with the old stable sort.

- [ ] **Step 1: Baseline** Run `pnpm --filter @belot/utils exec vitest run tests/gameUtils/playersScoreCalculationHelpers.test.ts` and expect PASS.
- [ ] **Step 2: Replace the filter+sort+at(0) with a reduce**

```ts
/** Returns the non-round player with the highest score (first one wins ties), optionally rounded. */
const getPlayerWithHighestScore = (
  playersScores: PlayerScore[],
  roundPlayer: Player | null,
  shouldRoundScore?: boolean,
  pointsType: string = POINTS_TYPE[0].id,
): PlayerScore | undefined => {
  const playerWithHighestScore = playersScores.reduce<PlayerScore | undefined>(
    (highest, playerScore) =>
      playerScore.playerId !== roundPlayer?.id && (!highest || playerScore.score > highest.score)
        ? playerScore
        : highest,
    undefined,
  );

  if (playerWithHighestScore && shouldRoundScore) {
    return {
      ...playerWithHighestScore,
      score: roundScoreValue(playerWithHighestScore.score, pointsType),
    };
  }

  return playerWithHighestScore;
};
```

- [ ] **Step 3: Verify** Run the test from Step 1, then `pnpm --filter @belot/utils lint` and `pnpm --filter @belot/utils typecheck`. All must pass.
- [ ] **Step 4: Commit** `git commit -am "refactor(utils): find highest opponent score in a single pass"` (plus the Co-authored-by trailer).

---

### Outcomes

Done: 1, 2, 3, 5-6 (extracted `restoreRoundsScores` and `persistFinishedRound`), 8 (JSDoc only), 9, 13, 14.
Slice 4 was reduced to a type alias and JSDoc, since both files are under 200 lines.

Skipped on purpose:

- 5: runtime validation of stored JSON would change behavior for malformed data.
- 7: the per-second re-render in `useDevToolsAuth` is intended; the UI shows the countdown.
- 10: the atomic toggle query needs a new service API and test rewrites, for an admin-only endpoint.
- 11, 15: web and mobile helpers differ per platform, and the shared logic already lives in `packages/*`.
- 12: `ui/field.tsx` is a shadcn primitive, like the excluded mobile `ui/*`.
- 14 (partial): `window.innerHeight` and the `Object.keys` cast were left as they are.
