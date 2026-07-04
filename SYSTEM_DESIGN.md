# System Design Write-up: Rent & Flatmate Finder

## Compatibility Scoring Design

The core matching problem is reduced to two objective signals the spec calls out explicitly:
budget fit and location fit. Rather than let the LLM freely reason about arbitrary criteria, the
prompt is constrained to *only* those two dimensions, with a strict output contract:
`{ score: number, explanation: string }`. This keeps scores interpretable, comparable across
listings, and resistant to prompt drift.

A key design decision is **when** scoring happens and **where it lives**. Two related but
distinct scores exist in the system:

1. **Preview scores**, computed on-the-fly when a tenant browses `/api/listings`, used purely
   to rank the list in the UI. These are cheap, ephemeral, and recomputed per request since no
   permanent record should exist until the tenant commits to an action.
2. **Persisted scores**, computed exactly once when a tenant clicks "Express Interest," and
   written onto the `Interest` document (`compatibilityScore`, `compatibilityExplanation`,
   `scoreSource`). This is the score of record — the one shown to the owner, the one that
   triggers the high-score email, and the one both parties see historically. It is never
   recomputed on subsequent reads, satisfying the requirement that scoring happen once and be
   cached in the database.

This split means the expensive, side-effect-bearing computation (LLM call + potential email)
happens exactly once per tenant–listing pair, enforced by a unique compound index on
`(tenant, listing)` in the `Interest` collection, which also prevents duplicate interest
submissions at the database level.

## LLM Integration and Fallback

`llmService.js` calls a configurable OpenAI-compatible chat completions endpoint with a low
temperature (0.3) to favor consistency, and validates the response strictly: it must parse as
JSON and contain a numeric score in [0, 100]. Any failure — missing API key, network timeout,
non-JSON response, or an out-of-range score — throws, and `compatibilityService.js` catches this
and transparently falls back to `ruleBasedScore()`.

The rule-based scorer mirrors the LLM's stated criteria so the fallback is not a degraded
guess but a principled deterministic version of the same rubric: up to 60 points for budget fit
(full marks if rent falls within `[budgetMin, budgetMax]`, partial credit that decays linearly as
rent moves outside that range up to a 20%-of-budget tolerance band), up to 40 points for location
fit (exact string match, partial credit for substring overlap, e.g. "Hitech City" vs "Hitech
City, Hyderabad"), and a small bonus for matching room type. This guarantees the system never
blocks on an LLM outage — a hard requirement — while keeping fallback scores meaningfully
correlated with the same signals the LLM would have used. Every stored score carries a
`scoreSource` flag (`llm` or `rule-based`) so the UI can be transparent about which path
produced it, and so evaluators can audit fallback behavior directly from the database.

## Chat Implementation

Chat is intentionally gated on `Interest.status === "accepted"` rather than being a general
messaging feature — this matches the workflow (interest → owner decision → chat unlocks) and
avoids building open messaging between strangers. Socket.IO handles real-time delivery:
connections authenticate via the same JWT used for REST calls (verified in a `io.use` middleware
before the handshake completes), and each conversation is a Socket.IO room keyed by
`interest_<interestId>`. Both `join_conversation` and `send_message` re-validate on every call
that the interest is accepted and that the socket's user is a participant (tenant or owner on
that specific Interest) — this defends against a client trying to join or post to a room it
isn't authorized for, even if it guesses a valid Interest ID.

Every message is written to MongoDB (`Message` collection, indexed on `(interest, createdAt)`)
*before* being broadcast, so persistence never depends on delivery succeeding, and REST endpoint
`/api/chat/:interestId/messages` provides full history for a client reconnecting or loading the
thread for the first time. This durable-write-then-broadcast pattern means no messages are lost
if a client disconnects mid-conversation.

## Notification Flow

Two notification triggers map directly to the two "key events" in the spec. First, when a tenant
expresses interest and the freshly computed score exceeds `HIGH_SCORE_THRESHOLD` (env-configurable,
default 80), the owner is emailed immediately with the tenant's name, the score, and the
explanation — giving owners a way to triage strong matches without checking the dashboard.
Second, when an owner accepts or declines, the tenant is emailed the decision, with an added nudge
toward the chat feature on acceptance. Both paths go through a single `emailService.js` wrapper
around Nodemailer that gracefully no-ops (logging to console instead of throwing) when SMTP
credentials aren't configured, so the rest of the request — creating the Interest, or recording
the decision — always succeeds even if email delivery isn't set up, and idempotency flags
(`highScoreNotificationSent`, `decisionNotificationSent`) record whether the send actually
succeeded for auditability.
