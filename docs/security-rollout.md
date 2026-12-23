# Visit security rollout

## Before staging writes

Confirm project ptomztoptbirkhxazwnd in the dashboard and connection metadata. Reconcile the migration history with the actual schema and review any unexplained changes. Rotate exposed credentials, restrict workflow access, take a recoverable snapshot and rehearse restore on an isolated copy. The manual main workflow only previews pending files. It does not validate SQL execution. Obtain separate approval for writes.

## Identity cutover

Drain old workers before applying the identity migration. Generate an independent random 32-byte secret for each environment in a secret manager. Set RLS_IDENTITY_KEY to its 64 hex digits on the API only. As migration owner use a parameterized query with the raw bytes bound to $1 to provision the singleton.

    INSERT INTO smartcare_private.identity_key(secret) VALUES ($1)

For rotation, drain connections, replace the singleton secret with a bound UPDATE and switch all workers together. Keep the previous version available for coordinated rollback. Never log bind values. Confirm the runtime login is smartcare_backend without ownership, elevated memberships or BYPASSRLS. Verify startup, login audit persistence, denied unsigned access, pooled connection isolation and patient and doctor visibility. A compromised API process with the secret remains trusted. Keep maintenance credentials off application hosts.

## Clinical recovery

Store SUMMARY_ACTIVE_KEY as a separate Fernet key. Include all required old keys, including the original ENCRYPTION_KEY for legacy notes, in comma-separated SUMMARY_PREVIOUS_KEYS. Back up versioned keys separately from database backups with restricted access. On an isolated restore, verify the host and project independently because database names can repeat. Supply SUMMARY_MAINTENANCE_DSN only to a maintenance operator with full table visibility. From smartcare-backend run

    python -m scripts.rotate_summary_keys --database DATABASE_NAME

Verify the count against the owner count. With writers paused and explicit write approval add --apply to rotate in one transaction. Repeat verification with only the active key, check a signed summary through both authorized accounts and confirm unrelated accounts cannot read it. Retain historical keys offline through backup expiry. Restore matching keys and snapshot together if recovery is needed.

## Video

Require secure WebSockets and a self-hosted LiveKit server configured with room.auto_create set to false. Verify that a recently issued token cannot recreate a deleted room. Test cancellation and completion with connected clients and retry if closure returns 503. Token expiry alone does not terminate a connected session. Verify device permissions, network interruption and reconnect on real devices before release.
