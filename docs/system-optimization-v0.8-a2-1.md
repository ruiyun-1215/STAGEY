# V0.8-A2.1 — ticket data consistency

- Refresh order snapshots on storage/focus events and before mutations. Reject intervening writes detected immediately before publishing.
- Reject malformed, duplicate order/release IDs and invalid refund records on reads used for mutations; preserve original storage. On invalid data, display retains last valid snapshot (empty if none).
- Check duplicate request ID against owner and selection; retain deterministic ticket projection and existing limit rules.
- Synchronize demo member selection across tabs. Keep all storage keys and legacy order owner fallback.
- Existing ticketService and exchangeService derive from shared orders and are unchanged. No new dependencies or visual/pool changes.
- localStorage is not transactional: simultaneous cross-tab writes can still race. This is not real payment, authentication or multi-user concurrency protection.
- Browser build and acceptance pending: cross-tab sequential purchases, refunds, duplicate actions, expired orders, member switch, legacy records, malformed storage in an isolated test profile.
