# Getting started with Orbit

This is the customer-zero path for Orbit. Follow it in order and you will prove the important part of the demo: Orbit reads Google Calendar and creates Gmail drafts only after the signed-in user connects Google. It never sends email, and Google tokens stay on the server through Auth0 Token Vault.

You have two ways to start:

- **Use the hosted demo** when you only need to validate the user experience.
- **Run it locally** when you want to test the setup the way a customer would.

Do not write real passwords, client secrets, access tokens, refresh tokens, or AI Gateway keys in issues, pull requests, screenshots, or notes. Use the credential store your team already approved. The Auth0 client ID is redacted in the setup screenshots below.

## What success looks like

| Check | Expected result |
| --- | --- |
| Open the app while signed out | The Orbit landing page shows **Sign in** and **Meet your assistant** |
| Sign in with the designated test user | The assistant workspace and prompt suggestions are visible |
| Ask about the next seven days before connecting Google | The **Connect Google** consent card appears before any Google data is returned |
| Complete Google consent | The popup closes, the interrupted request resumes, and Orbit answers with the calendar result |
| Ask for a second calendar or draft request | Orbit uses the existing connection without asking you to connect Google again |
| Ask for an email draft without all details | Orbit asks for the missing recipient, subject, or body before drafting |
| Provide complete draft details | The Gmail tool reports `draft_created_not_sent` |
| Check Gmail | The message is in **Drafts** with the expected recipient, subject, and body; no matching message is in **Sent** |
| Sign out | The app returns to the signed-out landing page |

Exact assistant wording can vary because the chat is model-driven. QA should validate the behavior, the tool state, and the Gmail result rather than requiring a specific sentence.

## Part 1: Validate the hosted demo

Use this path for a quick QA pass. Use a private browser window if you want a clean session. Open the deployment under test: production, or the Vercel preview URL supplied with the pull request.

1. Open the app and confirm that the signed-out landing page is visible.
2. Select **Meet your assistant** or **Sign in**. Orbit sends sign-in straight to the Google connection named in `AUTH0_GOOGLE_CONNECTION`, so sign in with the test Google account. Google's sign-in screens here are not Orbit's **Connect Google** consent; that comes later.
3. Confirm that the assistant workspace opens. If the app asks you to sign in again for offline access, stop. Sign out and sign in again after the application configuration is fixed; Token Vault cannot use the session without an Auth0 refresh token.
4. Select **Find your focus**, or type `What's on my calendar over the next seven days?`
5. Confirm that the **Connect Google** card appears before calendar data is shown. Select **Connect Google**. Allow popups if the browser blocks the connection window. If calendar data appears without the card, the test user is already connected: record it, have the tenant owner delete that user's connected Google account in Auth0 and revoke Orbit's access in the Google account (Google lists it as `auth0.com`), then sign out and start again from step 1.
6. Complete the Google consent flow with the test Google account. Approve both requested permissions: **View events on all your calendars** and **Manage drafts and send emails**. Google's Gmail label includes sending, but Orbit only creates drafts.
7. Return to the Orbit window. The popup should close and the interrupted calendar request should resume without retyping the prompt. Confirm that Orbit reports the calendar result and does not expose a token.
8. Ask another calendar question, such as `What is on my calendar tomorrow?` Confirm that Orbit does not ask you to connect Google again, that "tomorrow" is the day after today in your browser's time zone, and that event times appear in the event's time zone (for example `2:15 PM CST`), not UTC.
9. Select **New conversation**, then **Start with a draft**, or type `Help me draft an email. Ask me for the recipient and what I'd like to say.` in the current chat.
10. Provide a test recipient, subject, and body when asked. Expand the **Gmail · draft only · output available** tool row and confirm it reports `draft_created_not_sent`, and that Orbit treats the result as a draft and does not claim that the email was sent.
11. Open Gmail as the same Google test account. Confirm that the message appears in **Drafts** with the expected recipient, subject, and body. Confirm that no matching message appears in **Sent**.
12. Sign out with the **↗** icon beside your name at the bottom of the sidebar, and confirm that the app returns to the landing page.

If consent is cancelled, Orbit can ask again. That is expected. If consent succeeds but every Google request still fails, stop and check the connection scopes, Google API enablement, My Account API permission, and refresh token configuration in Part 2.

## Part 2: Configure Auth0 and Google from scratch

Use a tenant that supports Token Vault and Connected Accounts. Use a dedicated Google connection for this demo. Do not widen scopes on a shared demo connection.

### 1. Register the web application

1. In the Auth0 Dashboard, go to **Applications → Applications → Create Application**.
2. Set **Name** to `Orbit (Google Token Vault)`.
3. Choose **Regular Web Application**.
4. Create it.

![Create a Regular Web Application named Orbit (Google Token Vault)](getting-started/01-create-app-modal.png)

This is a confidential Next.js application. It is not a single-page application. The client secret stays on the Next.js server and never uses a `NEXT_PUBLIC_` environment variable.

Official reference: [Register Regular Web Applications](https://auth0.com/docs/get-started/auth0-overview/create-applications/regular-web-apps).

### 2. Configure application URLs

Open the application's **URLs** tab. For local development, configure:

| Setting | Local value |
| --- | --- |
| Allowed Callback URLs | `http://localhost:3000/auth/callback` |
| Allowed Logout URLs | `http://localhost:3000` |
| Allowed Web Origins | `http://localhost:3000` |

For a hosted deployment, add the same shapes with the deployment origin. If you use Vercel preview deployments, add the preview URL shape your team uses. The reference tenant uses these hosted entries:

| Setting | Hosted values |
| --- | --- |
| Allowed Callback URLs | `https://google-token-vault.vercel.app/auth/callback`, `https://google-token-vault-*.vercel.app/auth/callback` |
| Allowed Logout URLs | `https://google-token-vault.vercel.app`, `https://google-token-vault-*.vercel.app` |
| Allowed Web Origins | `https://google-token-vault.vercel.app`, `https://google-token-vault-*.vercel.app` |

![Configured callback, logout, and web origin URLs](getting-started/02-app-urls-configured.png)

Save the changes. Auth0 says application changes can take a short time to take effect, so retry once after a brief wait before debugging a brand-new configuration.

### 3. Enable the required grant types

Open **Settings → Advanced Settings → Grant Types**. The demo requires:

- **Authorization Code**
- **Refresh Token**
- **Token Vault**

![Grant types enabled for Orbit](getting-started/03-app-grant-types.png)

The Token Vault exchange grant is `urn:auth0:params:oauth:grant-type:token-exchange:federated-connection-access-token`. Orbit does not use CIBA, so do not enable the CIBA grant for this demo.

The reference screenshot is from a demo tenant and includes grants Orbit does not use. The required grants are the three listed above. Avoid enabling password-based or otherwise unnecessary grants.

Official reference: [Configure Token Vault](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/configure-token-vault).

### 4. Authorize the My Account API for Connected Accounts

1. Go to **Applications → APIs** and activate the **Auth0 My Account API** if it is not already active.
2. Open the application's **API Access** tab.
3. Under **User-delegated Access**, edit the **Auth0 My Account API**.
4. Grant `create:me:connected_accounts`.
5. Save.

![My Account API user-delegated access with the connected-account create permission](getting-started/04-app-my-account-api.png)

No Management API token is needed. This sample starts the connection flow and does not list or delete connected accounts, so `create:me:connected_accounts` is the only intentional My Account permission.

Official reference: [Connected Accounts for Token Vault](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/connected-accounts-for-token-vault).

### 5. Configure refresh tokens and MRRT

The app needs an Auth0 refresh token so the server can exchange through Token Vault after the user connects Google.

1. In the application settings, open **Refresh Token Expiration**.
2. Enable **Set Idle Refresh Token Lifetime** and **Set Maximum Refresh Token Lifetime**. Keep refresh token rotation off for this demo. The reference tenant uses `2592000` seconds for the idle lifetime and `31557600` seconds for the maximum lifetime.
3. Under **Multi-Resource Refresh Token**, select **Edit Configuration**.
4. Enable the **Auth0 My Account API**.
5. Save.

![Refresh token policy used with the Multi-Resource Refresh Token setup](getting-started/05-app-mrrt-policy.png)

Sign out and sign in again after changing refresh token or API access settings. Existing sessions do not pick up every change.

Official references: [Configure Refresh Token Expiration](https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-expiration) and [Multi-Resource Refresh Token](https://auth0.com/docs/secure/tokens/refresh-tokens/multi-resource-refresh-token).

### 6. Create the Google OAuth client

1. In Google Cloud, create or choose the project for this demo.
2. Enable the **Google Calendar API** and **Gmail API**.
3. Configure the OAuth consent screen for testing and add the Google test user.
4. Create an OAuth **Web application** client.
5. Add the Auth0 callback shown for your tenant, normally `https://YOUR_AUTH0_DOMAIN/login/callback`.
6. Copy the Google client ID and secret into the Auth0 social connection you create in the next step.

Keep this Google client dedicated to the demo. Production use of Gmail's restricted scopes can require Google's verification and security assessment process.

Official references: [Google Calendar API](https://developers.google.com/calendar/api), [Gmail API](https://developers.google.com/gmail/api), and [Google OAuth scopes](https://developers.google.com/identity/protocols/oauth2/scopes).

### 7. Configure the Google connection for Token Vault

1. In Auth0, create or open the dedicated Google social connection. The reference tenant uses `google-token-vault`.
2. Enter the Google client ID and secret.
3. Set **Purpose** to **Authentication and Connected Accounts for Token Vault**.
4. Enable **Offline Access** when Auth0 prompts for it. Connected Accounts requires a refresh token from Google.
5. Allow only the scopes the app needs:
   - `https://www.googleapis.com/auth/calendar.events.readonly`
   - `https://www.googleapis.com/auth/gmail.compose`
6. Save.

![Google connection configured for authentication and Connected Accounts for Token Vault](getting-started/07-google-connection-token-vault.png)

`calendar.events.readonly` lets Orbit read calendar events without changing them. `gmail.compose` can technically create or send mail, but Orbit only implements the Gmail drafts endpoint. It has no send tool or send endpoint. Treat that as a code boundary, not a Google scope boundary.

Official reference: [Configure Token Vault](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/configure-token-vault).

### 8. Enable only the intended connections

Open the application's **Connections** tab.

- Enable the login connection testers should use.
- Enable the dedicated Google connection, such as `google-token-vault`.
- Disable unrelated Google or demo connections for this application.

![Application connections limited to the test database and dedicated Google connection](getting-started/06-app-connections.png)

Review this even if you did not change any connection settings. New applications can inherit tenant connections you did not intend to expose.

### 9. Collect the application configuration

From the application, copy:

- Auth0 domain, as a hostname only. Example: `your-tenant.us.auth0.com`.
- Client ID.
- Client secret.

Generate a separate `AUTH0_SECRET` for each deployed environment:

```bash
openssl rand -hex 32
```

Never reuse the client secret as `AUTH0_SECRET`. They protect different things.

You also need:

- A Neon Postgres database connection string.
- A Vercel AI Gateway key for local development, or the Vercel project's OIDC integration for deployment.

## Part 3: Run locally

### Prerequisites

- Node **24**.
- pnpm through Corepack.
- The Auth0 and Google configuration from Part 2.
- A Neon Postgres database.
- A Vercel AI Gateway key for local development.
- A Google account with Calendar data you can use for testing.

### Install and configure

```bash
git clone https://github.com/focusOtter/google-token-vault.git
cd google-token-vault
nvm install 24
nvm use 24
corepack enable
corepack pnpm install --frozen-lockfile
cp .env.example .env.local
openssl rand -hex 32
```

Edit `.env.local` so it matches this block. Use the generated value as `AUTH0_SECRET`, and use your dedicated Google connection name as `AUTH0_GOOGLE_CONNECTION`:

```dotenv
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_GOOGLE_CONNECTION=google-token-vault
AUTH0_SECRET=your-random-64-character-hex-secret
APP_BASE_URL=http://localhost:3000
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
AI_GATEWAY_API_KEY=your-local-ai-gateway-key
AI_MODEL=openai/gpt-4.1-mini
```

`AUTH0_DOMAIN` is only the hostname. Do not include `https://` or a trailing slash. Keep `DATABASE_URL` in double quotes: Neon connection strings contain `&`, which breaks the `source` step below if unquoted. `AI_MODEL` is optional; omit it to use the default model.

### Migrate and start

Drizzle reads the shell environment, not `.env.local` automatically:

```bash
set -a
source .env.local
set +a
corepack pnpm db:migrate
corepack pnpm dev
```

Open <http://localhost:3000> and repeat the acceptance checks from Part 1.

Chat history can include personal calendar and email content. Use a test database and test Google account for customer-zero QA.

## Part 4: Deploy when local QA passes

The short path is:

1. Add the production callback, logout, and web origin URLs in Auth0.
2. Configure the same Auth0 environment variables in Vercel. Set `APP_BASE_URL` to the production origin.
3. Configure `DATABASE_URL` for the production Neon database and run the migration against it.
4. Use the Vercel project's AI Gateway OIDC integration where available. Otherwise provide a deployment-specific AI Gateway key.
5. Generate a new `AUTH0_SECRET` for production.
6. Deploy the app.
7. Sign in again on the hosted app.
8. Repeat the hosted acceptance checks.

For preview deployments, `APP_BASE_URL` must match the exact preview origin, and that exact callback shape must be allowed in Auth0. If wildcard preview URLs are used, verify Auth0 accepts the wildcard before QA starts.

## Troubleshooting

| Symptom | First thing to check |
| --- | --- |
| Auth0 rejects the callback or logout | The URLs must match exactly, including scheme, port, path, and no trailing slash. |
| The tester cannot choose the expected sign-in method | Open the application's **Connections** tab and disable unintended connections. |
| The app says to sign in again to obtain offline access | Confirm the Refresh Token grant is enabled, the sign-in request can use `offline_access`, and the user signed in after the latest configuration change. |
| The Connect Google popup does not open | Allow popups for the app origin and retry. |
| Google consent appears again after cancellation | Complete consent. Cancelling can cause another consent prompt. |
| The wrong Google connection is used | Check `AUTH0_GOOGLE_CONNECTION` and confirm the dedicated connection is enabled for this application. |
| The app cannot start the connect-account flow | Check the Token Vault grant, the Auth0 My Account API activation, and the `create:me:connected_accounts` user-delegated grant. |
| The user connects Google but no refresh token is available server-side | Check MRRT, the My Account API grant, refresh token settings, and whether the user signed in after the latest configuration change. |
| Google returns 401 or 403 after consent | Confirm both Google APIs are enabled in Google Cloud and the connection includes `https://www.googleapis.com/auth/calendar.events.readonly` and `https://www.googleapis.com/auth/gmail.compose`. |
| Calendar results are empty | The tool reads the primary calendar for the requested range and defaults to the next seven days. Confirm the test account has events in that range. |
| More than 100 calendar events may exist | The tool returns at most 100 events. If `hasMore` is true, Orbit should disclose truncation rather than treating the count as the total. |
| No Gmail draft appears | Check Gmail Drafts for the same Google account that completed consent. Confirm the `gmail.compose` scope and look for tool errors in Orbit. |
| A retry creates another draft | Draft creation is not idempotent. Check existing drafts before retrying a completed request. |
| Chat history does not load or save | Check `DATABASE_URL`, the Neon database, and whether `pnpm db:migrate` ran against that database. |
| The model request fails | Check `AI_GATEWAY_API_KEY` locally or the Vercel OIDC integration in deployment, then check `AI_MODEL`. |
| An access token or refresh token appears in the browser or chat | Stop QA and file a security bug. Tokens should not be displayed. |

## QA sign-off

A passing customer-zero run means you can answer yes to all of these:

- The hosted or local app signs in the designated test user.
- The first Google-dependent prompt asks the user to connect Google before returning Google data.
- Google consent includes Calendar read access and Gmail compose access.
- The popup closes and the interrupted tool resumes without retyping the prompt.
- Orbit answers a Calendar question from the signed-in user's primary calendar, with event times in the event's time zone rather than UTC.
- A second Google request does not require another connection.
- Orbit asks for missing draft details before creating a draft.
- The Gmail tool reports `draft_created_not_sent`.
- The expected message appears in Gmail Drafts.
- No matching message appears in Gmail Sent.
- Orbit does not display access tokens or refresh tokens.
- No secret or token was pasted into the repo, an issue, or a pull request.
