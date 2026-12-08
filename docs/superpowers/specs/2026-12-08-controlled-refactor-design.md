# Controlled Refactor Design

## Goal

Improve structure, naming, types, performance, reuse and readability across the monorepo while
keeping behavior identical. Work happens in small slices, each verified before the next starts.

## Scope

- In scope: `packages/*`, `apps/api`, `apps/web`, `apps/mobile` (excluding `components/ui/*`).
- Out of scope: `apps/mobile/components/ui/*` (generated primitives), test-only files except where a
  rename or move forces an update.

## Rules

1. **Behavior is frozen.** Existing tests must pass unchanged. A test is edited only when a
   rename or move requires it, and the assertion itself stays the same.
2. **One slice at a time.** Each slice touches one concern in one workspace and is its own commit
   (Conventional Commit subject).
3. **Verify every slice.** Run the affected workspace's tests (one worker, never parallel), then
   `lint` and `typecheck`. Never run the full suite in one invocation. Stop and report on any failure.
4. **Merge only with foresight.** Before merging two similar functions or helpers, ask: will they
   likely diverge in the future, and how hard would it be to split them back apart? If the answer is
   unclear or "hard", keep them separate.
5. **Share only what both sides actually use.** No speculative abstractions. Shared code moves to
   `packages/*` only when web and mobile both consume it, using platform adapters where needed.
6. **Files stay under about 200 lines**, split along real responsibilities.
7. **Docs.** Short JSDoc (1-4 lines: purpose, params, return) on exported functions, hooks and
   components touched by a slice. Inline comments only for non-obvious logic, never more than 3 lines.
8. **Fewer lines, same result**, but never at the cost of clarity.

## Slices (in order)

| #   | Workspace  | Change                                                                                                            |
| --- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | utils      | `getPlayerWithHighestScore`: single-pass maximum instead of filter+sort                                           |
| 2   | utils      | `scoreChangeHelpers`: share update structure between player/team, remove `as` casts (apply rule 4)                |
| 3   | utils      | Split `playersScoreCalculationHelpers` (222 lines): opponent/tie calc vs per-player updates                       |
| 4   | utils      | Split `prepareStates` (165) and `pointsTypeHelpers` (159) by responsibility                                       |
| 5   | hooks      | Typed parsers for stored data in `useLoadGameData` / `useLoadPreviousPlayers`, reused                             |
| 6   | hooks      | Split `useLoadGameData` (172) and `useHandleNextRound` (186)                                                      |
| 7   | hooks      | `useDevToolsAuth`: isolate countdown to stop per-second consumer re-renders                                       |
| 8   | api pkg    | `apiFetch<T>`: make the unchecked `data as T` boundary explicit                                                   |
| 9   | apps/api   | `game-validators` (213): use `GameMode`, extract repeated ID/score checks, split shape rules from Express wiring  |
| 10  | apps/api   | Feature-toggle routes: atomic query instead of read-then-write                                                    |
| 11  | web+mobile | Shared helpers (`getApiBaseUrl`, `subscribeToVisibilityChange`, `getDeviceLanguage`, storage) behind adapters     |
| 12  | web        | Split `ui/field.tsx` (224)                                                                                        |
| 13  | mobile     | `ExtendedTooltip` typing, `usePreventBackPress` return type, drop needless memoization, rename dialog `Container` |
| 14  | web        | Replace casts (`themeHelpers`, `dev-tools`), resize-aware height in game-table, rename `getWebCurrentScoreColor`  |
| 15  | web+mobile | Investigate shared logic in game-table / next-round / starting-screen; extract only if real                       |

Slices 10 and 11 are behavior-adjacent and get extra care. Slice 15 begins as an investigation and
may conclude that nothing should be shared.

## Success criteria

- All existing tests, lint and typecheck pass after every slice.
- Coverage stays at 100%.
- No source file in scope above about 200 lines (excluding `components/ui/*`).
- Exported APIs in touched files have concise JSDoc.
