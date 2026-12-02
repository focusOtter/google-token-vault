# Orbit Demo Library walkthrough — Writer draft

Audience: developers evaluating Orbit from the Auth0 Demo Library.
Format: about 2 minute horizontal walkthrough, then vertical cutdowns.
Status: Writer draft for Video Producer, QA Engineer, and Michael approval.

## Writer notes

- The narration is written in a calm, matter-of-fact voice. Avoid upbeat filler, hype, and lines written only to sound clever.
- The spoken horizontal track is about 260 words. The getting-started section leaves room for clicks, screen reads, setup cards, and pauses.
- Exact setup detail stays on the setup cards and in `docs/getting-started.md`. The narration only names the shape of the setup.
- “Ay-P-I” is intentional wherever the clone should say API. Do not normalize it back to “API” in the spoken lines.
- Writer verification on December 1, 2026: the technical path below matches `README.md` and the in-progress getting-started guide in PR #6.
- Vertical versions must be recomposed for vertical video. Crop or zoom into the relevant portion of the screen. Do not center a horizontal recording inside a vertical canvas with empty space around it.

## Fact basis

Verified against `README.md`, `docs/getting-started.md` in PR #6, and QA's Orbit recordings on December 1, 2026:

- Orbit reads the signed-in user's primary Google Calendar.
- Orbit creates Gmail drafts only. It has no send tool or send endpoint.
- Google sign-in for the app and Google consent for Calendar plus Gmail access are separate steps in the QA footage.
- The first Google-dependent prompt shows a **Connect Google** consent card before Google data is returned.
- After consent, the popup closes and the interrupted Calendar request resumes without the user retyping the prompt.
- A second Calendar request uses the existing Google connection instead of asking for consent again.
- Calendar event times are shown in the event's time zone rather than UTC.
- Orbit asks for missing recipient, subject, or body details before creating an email draft.
- The Gmail tool reports `draft_created_not_sent` after creating a draft.
- QA confirmed the draft in Gmail **Drafts** and confirmed no matching message in **Sent**.
- Auth0 Token Vault performs the server-side Google token exchange. The model sees tool results, not credentials.
- `gmail.compose` can technically create or send mail. Orbit treats draft-only behavior as a code boundary. It is not a Google scope boundary.

## At a glance

| Time | Part | What is on screen | Who is talking |
| --- | --- | --- | --- |
| 0:00-0:06 | Hook | Connect Google consent card blocks the Calendar answer | Voiceover |
| 0:06-0:17 | Premise | Orbit landing page and assistant workspace | Voiceover |
| 0:17-0:31 | Sign-in and consent | Google sign-in, Connect Google popup, Calendar and Gmail consent | Voiceover |
| 0:31-0:45 | Calendar result | Popup closes, interrupted request resumes, Calendar answer appears | Voiceover |
| 0:45-0:55 | Existing connection | Second Calendar question answers without another consent prompt | Voiceover |
| 0:55-1:15 | Draft-only email | Missing-detail prompt, Gmail tool row, Gmail Drafts, empty Sent | Voiceover |
| 1:15-1:27 | Security boundary | Architecture diagram or token-boundary overlay | Voiceover |
| 1:27-1:52 | Getting started | Guide, setup cards, local command | Voiceover |
| 1:52-1:58 | Why it matters | One HeyGen talking-head beat, maximum 8 seconds | Michael avatar |
| 1:58-2:04 | Close | Orbit title and Demo Library URL | Voiceover |

## Horizontal script

### 0:00-0:06 — Hook

[Open on the Connect Google card in the assistant workspace. The Calendar answer has not appeared yet.]

Orbit will not answer this Calendar question yet. First, it asks to connect Google.

### 0:06-0:17 — Premise

[Show the Orbit landing page. Cut to the assistant workspace and the prompt suggestions.]

Orbit is a Next.js assistant for Google Calendar and Gmail.
It reads Calendar and creates Gmail drafts.
It never sends email.

### 0:17-0:31 — Sign-in and consent

[Use QA's Google sign-in footage. Then show the Connect Google popup. Make the two steps visually distinct with simple labels: “sign in to Orbit” and “connect Google.”]

The first Google sign-in gets you into Orbit.
Connecting Google for Calendar and Gmail access is separate.
When Orbit needs Google data, it shows the Connect Google card.

### 0:31-0:45 — Calendar result

[Show the consent approval, the popup closing, and the interrupted Calendar request resuming. Keep the Calendar answer visible long enough to read two event rows.]

The popup asks for Calendar read access and Gmail compose access.
After approval, it closes.
The interrupted request resumes without retyping.
Orbit answers from the primary Calendar.
Event times stay in their own time zone.

### 0:45-0:55 — Existing connection

[Show the follow-up Calendar question. Emphasize that no new Connect Google card appears.]

A second Calendar question uses the existing connection.
Orbit does not ask again.
Auth0 Token Vault supplies the Google access token inside the server-side tool.

### 0:55-1:15 — Draft-only email

[Show the draft prompt. Then show Orbit asking for missing details, the completed details, and the Gmail tool row. Cut to Gmail Drafts and the empty Sent view.]

For email, Orbit asks for missing details first.
With the recipient, subject, and body present, the Gmail draft-only tool runs.
The result reads `draft_created_not_sent`.
Gmail shows the message in Drafts.
Sent stays empty.

### 1:15-1:27 — Security boundary

[Show the architecture diagram. Emphasize the server-side Token Vault exchange and the Gmail drafts endpoint.]

That is the boundary.
Token Vault keeps the Google token exchange on the server.
The model sees tool results, not credentials.
Gmail compose permission can technically send mail.
This app only implements the drafts endpoint.

### 1:27-1:52 — Getting started

[Show the getting-started guide. Put five short setup cards on screen: Auth0 app, Token Vault grants, My Account Ay-P-I, Google connection, local env. End on `corepack pnpm dev`.]

To try it, open the hosted demo.
Sign in, ask about your week, connect Google, then create a draft and check Gmail.

To run it yourself, follow the getting-started guide.
It covers Auth0, Google, Neon, environment setup, migration, and `corepack pnpm dev`.

### 1:52-1:58 — HeyGen beat

[One HeyGen talking-head beat. Maximum 8 seconds. Use Michael's ElevenLabs voice line as the lip-sync source. Do not use it as the hook.]

Consent connects Google. Token Vault keeps the token exchange server-side.

### 1:58-2:04 — Close

[Return to the Orbit title screen. End on the Demo Library URL.]

Orbit is built for the Demo Library.
Calendar access is explicit.
Gmail output is draft-only.

## Vertical cutdowns

[Vertical framing requirement for every clip: recompose each shot for 9:16. Crop or zoom into the active prompt, Connect Google card, consent popup, tool row, Gmail folder, architecture detail, or guide section. Use pan-and-scan when needed. Text that matters should be readable on a phone. Do not place the full horizontal recording in the middle of a vertical layout.]

### Clip 1 — Connect before Calendar, 40 seconds

[Open with a tight 9:16 crop on the Connect Google card. Cut to the consent popup, the popup closing, and the Calendar answer. Use a close crop on the second Calendar answer. End on the Token Vault portion of the architecture diagram.]

Orbit will not answer this Calendar question yet. First, it asks to connect Google.

The first Google sign-in gets you into Orbit. Connecting Google for Calendar and Gmail access is a separate step.

After approval, the popup closes. The interrupted Calendar request resumes without retyping the prompt.

A second Calendar question uses the existing connection. Auth0 Token Vault supplies the Google token to the server-side tool.

### Clip 2 — Drafts, not sent email, 38 seconds

[Open with a tight crop on the Gmail draft-only tool row. Cut to Orbit asking for missing details, then the completed draft request. End with vertical crops of Gmail Drafts and the empty Sent folder.]

Orbit creates Gmail drafts. It never sends email.

For email, it asks for missing details before drafting. Once the recipient, subject, and body are present, the Gmail draft-only tool runs.

The tool result reads `draft_created_not_sent`.

Gmail shows the message in Drafts. Sent stays empty.

### Clip 3 — Run it yourself, 45 seconds

[Use close crops of the hosted demo path, the getting-started guide, the Auth0 setup cards, the env block, the migration command, and `corepack pnpm dev`. Show one action at a time.]

Start with the hosted demo. Sign in. Ask about the next seven days. Connect Google. Ask a second Calendar question. Then create a draft and check Gmail.

To run it yourself, clone the repository and follow the getting-started guide.

Create a regular web application in Auth0. Enable Authorization Code, Refresh Token, and Token Vault grants. Authorize the My Account Ay-P-I for connected accounts. Configure the dedicated Google connection, Neon, and the local environment.

Then migrate the database and run `corepack pnpm dev`.

## Production notes

- Use QA's verified recordings because the Auth0 app is intentionally reset after QA.
- Do not show access tokens, refresh tokens, passwords, client secrets, Google client secrets, or real credential values.
- Blur or cover the QA test email address wherever it appears.
- Crop browser chrome, test recording overlays, taskbars, and off-topic tabs where possible.
- Keep the “sign in to Orbit” and “connect Google” steps visually distinct. The footage can otherwise make them look like the same consent.
- Read `draft_created_not_sent` as “draft created, not sent.”
- Read `corepack pnpm dev` as “corepack p-n-p-m dev.”
- Read `gmail.compose` as “Gmail dot compose” if it is mentioned.
- Write spoken API as “Ay-P-I” so the clone pronounces it correctly.
- Enable the platform AI-generated or altered-content label if this is published with the cloned voice or HeyGen avatar.
