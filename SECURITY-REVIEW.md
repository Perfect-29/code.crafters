# NOVA Phase 1 Security Review

Status: fixes implemented; migration not applied.

## Summary

| Severity | Area | Status |
|---|---|---|
| MEDIUM | Conversation IDOR | Fixed |
| MEDIUM | Supabase publishable-key compatibility | Fixed |
| LOW | Cookie format and ownership hash | Fixed |

## Conversation Ownership

The NOVA API now:

- Generates a 32-byte cryptographically random ownership token when no valid cookie exists.
- Stores only the SHA-256 hash of the token in `chatbot_conversations.owner_token_hash`.
- Sets the raw token in an HttpOnly, SameSite=Lax, path-scoped cookie.
- Uses `Secure` for the cookie in production.
- Rejects malformed conversation UUID values with HTTP 400.
- Requires both conversation UUID and owner hash before reading or creating message records.
- Rechecks ownership before storing streamed assistant messages and updating conversation timestamps.
- Refuses a supplied conversation UUID that does not belong to the visitor with HTTP 403.

The browser stores the conversation UUID in localStorage for continuity, but it is not used as authorization. Authorization is based on the server-side hash of the HttpOnly cookie.

## Supabase Key Compatibility

- Browser/publishable access supports `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` remains a backward-compatible fallback.
- The server URL supports `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL`.
- The service-role key is read only in `src/lib/supabase/server.ts`.
- Supported secret names are `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_SECRET_KEY`; no secret name is used in browser code.

## Migration Review

Pending migration:

`supabase/migrations/20251214120000_nova_chat.sql`

Proposed schema:

- `chatbot_conversations.id uuid`
- `chatbot_conversations.owner_token_hash text` containing exactly 64 hex characters
- `chatbot_messages.conversation_id` foreign key with cascade deletion
- UUID and timestamp columns
- Role/status constraints
- Conversation and message indexes
- RLS enabled
- Browser `anon` and `authenticated` table privileges revoked

No migration has been applied.

Before applying to production:

1. Use a staging Supabase project or a database snapshot.
2. Confirm no existing tables use the NOVA names.
3. Confirm migration history and current RLS policies.
4. Confirm the service-role key belongs to the intended Supabase project.
5. Run the migration once.
6. Verify owner-hash lookups, denied anonymous writes, and message cascade behavior.

No destructive operations are included.

## Environment Variables

Required for production:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Backward-compatible fallback:

```env
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Do not place the service-role key or Gemini API key in `NEXT_PUBLIC_*` variables.

## Tests

- `npm run lint`: passed.
- `npm run build`: passed.
- Missing Gemini key: HTTP 503.
- Invalid/missing message payload: HTTP 400.
- Malformed conversation UUID: HTTP 400.
- Publishable-key and anon-key fallback compile paths reviewed.
- Service-role key references exist only in server code.
- Cross-visitor database write testing requires Supabase credentials and migration approval; it was not executed.

## Pending Approval

Apply the migration only after explicit approval and staging verification.
