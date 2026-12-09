# Milestone 2: observation-led growth at 32 months

## Product outcome

Give a parent a calm weekly view of what Elise tried, what she enjoyed, what the parent noticed, and what to try next. The feature should connect play invitations, observations, and developmental targets without turning them into a pass/fail score.

## Developmental focus

The first 32-month cycle should cover six balanced areas:

- communication and back-and-forth interaction
- physical coordination and body confidence
- feelings, connection, and turn-taking
- everyday independence in eating, dressing, and tidying
- early mathematical language through sorting, comparing, and counting
- shared books, mark-making, and imaginative play

These areas are planning prompts. They are not diagnostic thresholds and should not be presented as a professional developmental assessment.

## Parent flow

1. The planner creates one record for each weekly activity with the status `planned`.
2. The parent can mark an activity `attempted`, `repeated`, or `skipped`.
3. Opening “Log an observation” marks the activity as attempted and selects its linked developmental target.
4. The parent records what happened, where it happened, and any words, gestures, choices, or interests they noticed.
5. The parent chooses `Noticed`, `Emerging`, `Developing`, or `Secure` for the observation.
6. The app suggests a follow-up invitation from the activity data. It does not infer a diagnosis or change a milestone status automatically.
7. The parent can save the complete record and observation snapshot to MongoDB through the existing recovery sync.

## Data additions

The next implementation should add an optional `followUp` field to observations and a `linkedActivityId` field when an observation begins from the weekly plan. Completion records should remain separate from milestone statuses:

```js
{
  id: "2026-W50:talk-and-find",
  weekKey: "2026-W50",
  activityId: "talk-and-find",
  status: "attempted",
  attemptedAt: "2026-12-10T00:00:00.000Z",
  updatedAt: "2026-12-10T00:00:00.000Z"
}
```

The existing `/api/sync/progress` endpoint can store `weeklyPlanRecords` inside its `data` document. No new backend endpoint is required for this milestone.

## Parent summary

Show counts such as “3 tried · 1 repeated · 2 to revisit”. Avoid percentages, streaks, rankings, or claims that more activity means better development. Add a chronological observation history filtered by area and week.

## AI boundary

AI may turn a parent’s free-text note into a clearer journal entry, suggest a simpler variation, or offer a related play invitation. It must label these as suggestions. It should not diagnose, assign a developmental age, or automatically mark a target secure.

## Acceptance criteria

- A completion action survives refresh.
- Completion records are included in push and pull recovery sync.
- A planner activity can open the linked observation target.
- Observation history retains date, status, note, activity link, and optional follow-up.
- The interface remains useful when no sync code is configured.
- A skipped activity remains visible as a parent choice and is never counted as a developmental failure.
