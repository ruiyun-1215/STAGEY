# V0.6-C
Member-scoped claim history and D7 pickup notices, read status persisted in existing stagey.lostFound.v1 (optional readAt, no migration). No physical pickup or actual authentication. Existing records preserved. Manual regression: A has two claims, one notice; B has one claim, one notice; mark A read, refresh, B unaffected. Member center integration deferred to V0.7.

Performance follow-up: returning from lost-found to pool visibly stutters per local report. App keeps PoolScene mounted; WaterApp skips draw when inactive but schedules RAF; resume calls resize and may redraw, alongside GSAP transition. Root cause not measured. Profile production preview, repeated navigation, canvas identity, frame timings before changing WebGL lifecycle. Do not mask build chunk warning.
