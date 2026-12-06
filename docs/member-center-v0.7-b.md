# V0.7-B — Member transaction integration
Read existing order/ticket/refund data only; no new storage or transaction rules.
Account: ticket status counts, refund/release purchase counts, latest three orders, member-scoped links. Tickets: URL status filters, direct refund link and account return. Exchange: URL view (pool/refund/history/purchases), member switching retains view; verification/payment reset on member change. Orders: member-preserving return links, recent-first list.
Acceptance: compare A/B counts with existing history; verify issued/refunded filters and empty state; direct history tabs survive reload; order/ticket/detail/account links retain B; existing refunds/purchases remain functional. No reset required.
Known: general booking still defaults A; global identity deferred D. Photo attribution and notifications C. No real auth. Existing pool stutter deferred V0.8 unless blocking.
