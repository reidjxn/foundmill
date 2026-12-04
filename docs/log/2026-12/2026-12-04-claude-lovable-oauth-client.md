---
date: 2026-12-04
branch: claude/lovable-oauth-client
title: Lovable connects with an OAuth client registered in Foundmill's Lovable workspace
areas: [connectors, shared, web, docs]
supersedes: []
---
## What changed
- Lovable refused both hosted ways in (founder's first connect, Dec 4, 2026):
  - the Client ID Metadata Document: "Client not supported", `unauthorized_client`;
  - open registration: `invalid_redirect_uri`, which Lovable limits to loopback or allowlisted redirects. Lovable's answer: "register an OAuth client in Lovable workspace settings and configure your app with its client ID and secret. Project and workspace scopes require a Business or Enterprise plan."
- `LOVABLE_MCP_CLIENT_ID` is now the id of the OAuth client the founder registers in Foundmill's Lovable workspace, and the new `LOVABLE_MCP_CLIENT_SECRET` is its secret. Both are on the gateway only; the secret is sealed in Railway. `LOVABLE_MCP.clientOf` sends the secret when it is set.
- The token and revocation requests now authenticate a registered client the way the server's metadata allows (`clientAuth` in `remote-mcp/oauth.ts`):
  - the secret goes in the form body (`client_secret_post`, as HubSpot);
  - or, when the metadata lists only `client_secret_basic`, in a Basic header (RFC 6749 §2.3.1), with nothing in the body.
  - A public client still sends its id only.
- Without a secret, nothing changes: `LOVABLE_MCP_CLIENT_ID` is read as the metadata document's URL, and `/oauth/lovable-client.json` stays.
- The OAuth callback now logs the vendor's `error_description` beside its error code, on one line and cut to 300 characters, and never the code or the state. When a founder's Free or Pro workspace refuses the scopes, the log shows Lovable's own words. That tells us whether Business is needed on the founder's workspace, or only on Foundmill's.
- The fallbacks stay: a project without Lovable connected, or one whose connect or create is refused, gets the Build with URL link.
- docs/DEPLOY.md and `.env.example` name the two variables.

## Decisions
### Post first, Basic only when it is the only way
The repo already sends a secret in the form body (HubSpot), and most servers that take a secret take it there. Basic is used only when the metadata lists it and not post, so a server that takes both keeps today's request.

### The metadata route stays as the fallback
With no secret set, the gateway behaves exactly as before. Setting only `LOVABLE_MCP_CLIENT_ID` to the issued id, without the secret, would send a confidential client's id as if it were public, and Lovable would refuse it. The PR body tells the founder to set both together.

## Not done
- Whether a founder's own Free or Pro workspace can grant `projects:create` to Foundmill's client is still unknown. The callback's log line now answers it on the first refused connect.
