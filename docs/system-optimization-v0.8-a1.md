# V0.8-A1

- Clarify unavailable member-scoped ticket and order messages without exposing other members' records.
- Preserve IME composition in concert search; commit query after composition ends, synchronize URL changes and clear draft on reset.
- Lost item search already has IME handling. Exchange search uses local React state; manual IME regression required, no change without evidence.
- Preserve all existing storage keys, data, routes, visual styles and pool lifecycle.
- Local build and browser acceptance pending. V0.8-A2 data invariants and V0.8-B pool performance remain separate.
