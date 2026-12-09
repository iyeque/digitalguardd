# Weekly completion record design

## Purpose

The weekly completion record should help a parent remember what was tried and what Elise enjoyed. It should not turn play into a scorecard or imply that an activity must be completed.

## Record shape

Store one record per planned activity and calendar week:

```js
{
  id: "2026-W50:talk-and-find",
  weekKey: "2026-W50",
  activityId: "talk-and-find",
  activityTitle: "Talk and find",
  status: "planned", // planned | attempted | repeated | skipped
  attemptedAt: null,
  completedAt: null,
  note: "",
  linkedObservationIds: [],
  updatedAt: "2026-12-10T00:00:00.000Z"
}
```

The record should use `attempted` when the family tried the invitation, even if Elise changed the activity or stopped early. `repeated` means the invitation was enjoyed or revisited more than once. `skipped` means the family intentionally left it for another day. `planned` is the initial state and should not be counted as a failure.

## Parent interaction

Each weekly-plan card should show three low-pressure actions:

- **Tried it**: changes `planned` to `attempted` and stores the time.
- **Did it again**: changes the record to `repeated`.
- **Skip this week**: changes the record to `skipped`.

The existing **Log an observation** action should also mark the activity as `attempted`, then open the journal with the linked milestone selected. A short optional note can remain in the observation journal rather than duplicating text in the completion record.

At the top of the planner, show a plain summary such as “2 tried · 1 to revisit”. Do not show percentages, streaks, rankings, or developmental scores.

## Storage and recovery sync

Add a versioned local key such as `elise_weekly_plan_records_v1`. Keep records bounded to the most recent 12 weeks. Include `weeklyPlanRecords` in the existing `localProgressSnapshot()` object. The current FastAPI `/api/sync/progress` endpoint already stores the snapshot as a single `data` document, so no new backend endpoint is required for v1.

When pulling from the cloud, restore `weeklyPlanRecords` only when it is an array. Merge records by `id`, with the record having the newer `updatedAt` winning. This avoids replacing a newer local action with an older device snapshot.

## Week handling

Use an ISO-like local week key based on the activity date. Generate the current week’s records when the planner opens, but do not write `skipped` or `attempted` states automatically. At the start of a new week, keep the previous weeks available in the parent history and create fresh `planned` records for the current plan.

## Future extension

Later versions can add a parent voice note or photo reference to the completion record, but those should remain optional and should reuse the existing voice-clip and observation systems. AI may suggest a variation after an attempted activity, but it should not infer developmental progress from completion status alone.
