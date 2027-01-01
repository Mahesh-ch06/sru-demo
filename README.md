# SRU Buddy voice demo

This repository contains a standalone English and Telugu browser assistant. It uses Sarvam for speech recognition, conversation, language repair and spoken audio. The browser demo needs no rented number, ChatGPT model or access to the live university portal. Sarvam usage consumes credits.

The [working prompt](VOICE_PROMPT.md) describes the conversation goals. The [runtime instructions](lib/prompt.js) guide Sarvam on open questions. The [work note](WORK_NOTE.md) records the evidence, test scenarios and limits of the latest change.

## Start a browser call

1. Use Node.js 24. Put `SARVAM_API_KEY` in the server environment or in an ignored `.env` file at the project root. There are no npm packages to install. The first build needs network access to GitHub for the public handbook.
2. Run `npm start` and open [localhost](http://localhost:3000) on that computer. Use HTTPS on a phone. If the demo is protected, use a seven-day invitation link or paste its demo code into the welcome screen. Keep the link private. Never paste a Sarvam key in the browser.
3. Tap **Start call** once and allow microphone access. Wait for **Listening**, speak normally, and pause briefly. Speak again after a reply or interrupt it. **Mute** suspends input and **End call** releases the microphone. Text entry also works without a microphone.
4. Try “Why should I choose SRU for CSE?”, “One more reason?” and “Can you say that again in Telugu?” in the same call.
5. Say “Speak slower”, “మెల్లగా మాట్లాడండి”, “Speak faster” or “Normal speed” to adjust pacing. The speaker button replays the latest completed answer in this tab. Starting a new question, clearing the conversation or ending the call releases that audio.

Use current Chrome or Safari in a normal browser tab. If an in-app browser cannot access your microphone, open the same call link in the system browser. Check site permissions, device input and media volume. Headphones can help with echo.

## What happens during a call

The microphone stays open during the call. A local detector sends individual utterances as mono 16 kHz WAV after 420 to 500 ms of quiet, with a 23-second cap per turn. An AudioWorklet captures audio, with a fallback for browsers that lack worklets. The browser receives the transcript and answer, then queues 24 kHz PCM audio as it arrives. It also supports a single WAV reply when streaming is unavailable. A brief resumption while recognition is pending can rejoin a split question. Speech during playback stops the response when the detector hears sustained input. Network latency and echo cancellation vary by device.

The server uses [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), Sarvam's conversation model and Bulbul. Each turn starts with automatic language detection. For an unexpected Indic script it retries in Telugu. A reply in the wrong script triggers a [translation check](https://docs.sarvam.ai/api-reference/text/translate-text). References come from [university pages](lib/university.js) and the public sources indexed below. The model cannot provide arbitrary reference URLs.

## How Buddy looks up an answer

Before startup, tests or deployment, [the index builder](scripts/sync-handbook.mjs) reads a pinned revision of the public SRU Buddy repository. It selects passages from 23 handbook and reference chapters, verified or university-reported facts, public faculty profiles, concession conditions, dining and transport notes, and programme-specific recruiter examples. Public videos appear only as links on request. It excludes unverified registry entries, older fee tables, student placement lists and personal contact fields. The generated index stays in the server build, outside the public directory and out of Git. No access to the live university portal, student records or its database is required.

[The search module](lib/retrieval.js) expands common spoken Telugu and English terms, ranks text and headings, and filters date-limited registry entries. It carries the previous topic into short follow-ups. Fixed rules handle common questions about attendance, library hours, hostel return times and placements. For other campus questions Sarvam gets up to five relevant excerpts. Guided tuition and scholarship amounts still use the separate calculator export. No handbook download takes place during a call.

To update the snapshot, review the new public sources and filters, change the pinned revision, then run `npm run build` and `npm test`. Use `npm run build -- --refresh` to rebuild the same revision. A missing source fails the build. Previously generated data is reused when the builder and pinned revision are unchanged. The snapshot does not update automatically when SRU Buddy changes.

## Help with paying fees

A student can say “నాకు ఫీజు కట్టడానికి డబ్బులు లేవు” or “I can’t afford this semester.” The assistant can check merit scholarships, explain how to ask [SRU Admissions](https://admission.sru.edu.in/) about concessions, and point to [Telangana ePASS](https://telanganaepass.cgg.gov.in/WhoareEligible.do) or [PM Vidyalaxmi](https://pmvidyalaxmi.co.in/) for further checks. It cannot confirm reimbursement, payment plans or loan approval. A counsellor number appears in the transcript when requested. The browser cannot place or transfer calls.

## Try a scholarship conversation

Try “I want to join CSE” or “నాకు సీఎస్‌ఈలో చేరాలని ఉంది”. Plain CSE is a complete choice. Give a preferred name or skip it. You can correct it later by saying “Call me Sai”. Buddy uses the name when sharing your estimate. Accept the scholarship offer by voice, typing or tapping a reply. “Yes, for CSE” goes directly to Intermediate marks. No date of birth is needed. Try “అవును తెలుసుకోవాలనుంది” and then “920/1000”. You can correct the marks, switch branches, ask what is included, or ask for just Semester 2. Ask “How much is my scholarship?” after the estimate to hear the tuition saving per semester. A direct tuition question still works without a name.

The server reads the [SRU Buddy calculator snapshot](lib/scholarships.json) for 2027–28. It matches the student's score against the exported ranges and reads the precomputed tuition and first two semester totals. Those totals include mandatory charges and exclude optional accommodation, transport and concessions. Each is an estimate subject to university verification. There is no yearly or full-course quote. Standard tuition for a selected study year is listed [by semester](lib/tuition.js).

- Intermediate defaults to State Board. Naming CBSE or ICSE selects that table. Raw marks above 100 use a total of 1,000, or 500 for CBSE/ICSE marks up to 500. Give an explicit fraction for other totals. Postgraduate estimates use the qualifying degree percentage.
- The guided estimate covers board and degree scores. Use the linked university calculator for entrance exams or additional concessions. This demo does not submit applications, collect phone numbers or access student records.
- To refresh the data, run `node scripts/import-scholarships.mjs /path/to/University-AI <commit>` and then `npm test`. The importer only reads the calculator’s generated `frontend/src/data/feeConfig.json` at that revision. Review the intake, programme mapping and totals before publishing. Never hand-edit the generated rows.

## Privacy and conversation history

Use a nickname and sample marks for a demonstration. Sarvam processes microphone audio and synthesises spoken replies. The browser keeps the current course, optional name, marks and pending question in tab memory. Each request sends these details to the demo server alongside at most six recent exchanges. The browser omits the text of guided and financial support turns from that recent chat history. The free-form chat model receives the selected course and up to six recent exchanges, excluding guided name and marks turns. The in-memory audio cache accepts only fixed public replies. There is no transcript or audio database. Ending a call resets context. Clearing the conversation or reloading the page removes the visible transcript. Provider processing policies apply.

The university notes are a dated snapshot of public SRU pages. Check the linked sources for current fees, deadlines and availability. The browser conversation is independent of the optional hosted telephone agent below.

## Deploy on Vercel

Use the repository root with the Other preset, Node 24, and the included `vercel.json`. Set `SARVAM_API_KEY` and a random `DEMO_ACCESS_CODE` as **sensitive** server environment variables for the intended deployment environment. Redeploy after changing either value. Do not use a public client prefix for these variables. Keep the link private and rotate the demo code to revoke shared access. Without a demo code any visitor can spend credits. The per-instance request limit is only a basic safeguard. Add authenticated access and a durable rate limit before offering this to a larger audience.

Generate a private, seven-day invitation on the owner’s machine using the same random, high-entropy `DEMO_ACCESS_CODE` as the Vercel demo. Run the following from the project directory.

```sh
node --env-file=.env --input-type=module -e "import {invitation} from './lib/access.js'; console.log('/join/' + invitation())"
```

Append the resulting path to the demo origin. Treat it as a temporary credential and keep it out of public channels. The text after `/join/` can also be pasted into the demo code field. The server issues a secure browser cookie that expires with the invitation. The link works even if the browser strips URL fragments. Old private links still work. Rotate `DEMO_ACCESS_CODE` and redeploy to revoke existing invitations and sessions.

After the initial index build, run `npm test` for offline checks of turn detection, request validation, language switching, response handling and source links. Use synthetic speech and verify the hardware microphone on your own devices before a live demonstration.

## Optional phone demo

The Python tools and [agent brief](AGENT.md) are a separate three-minute telephone smoke test. Deploying the browser app does not activate a number or give that draft access to the handbook.

### Reuse the browser answers on a future phone line

The browser uses [answerTurn](lib/answer.js) for the text of each response. To reuse it, expose a separately authenticated JSON webhook for a [Sarvam API tool](https://docs.sarvam.ai/voice-agents/build/tools/https-tool). Keep credentials in server and Sarvam secrets. Validate the incoming text, isolate memory and up to six recent exchanges per call, omit private turns from that history, and clear the session on hang-up or expiry. Return the answer text and language to the voice agent. The browser endpoint streams audio and is unsuitable as a phone webhook.

Test language changes, interruptions, scholarship consent and dropped calls with a dedicated agent version before assigning a [supported number](https://docs.sarvam.ai/voice-agents/deploy/telephony) to an [inbound deployment](https://docs.sarvam.ai/api-reference/deployments/create). Phone audio, recognition and latency can differ from the browser. This repository has no active telephone webhook.

## Answer an incoming call

1. Sign in to [Sarvam](https://indus.sarvam.ai/) and open **Voice Agents → Build → Agents**. Use the [agent brief](AGENT.md) to create the draft. Review its greeting, allowed languages, call length and recording settings.
2. Speak to it in **Test Agent**. Run the checks in the brief and commit the tested agent version in Sarvam.
3. Open **Deploy → Phone Numbers**. Choose an unused demo line, or use **Add connection → Rent from Sarvam**, complete KYC and review the recurring rental and usage charges. Keep your own mobile as the caller.
4. Open **Deploy → Inbounds → Create Inbound**. Select the tested version, connection and demo number. Choose a window in Asia/Kolkata that includes your test time. Review the details and deploy.
5. Dial that assigned number from your mobile. Check the greeting, ask a question, switch languages, interrupt and hang up. If it does not answer, check the active deployment, number assignment, schedule and available balance.

Sarvam hosts the phone conversation. Your computer can be off. A GitHub push or an API key by itself cannot activate a number. Use synthetic questions only. Review the workspace's recording and transcript settings before the test. **Pause** the inbound deployment when finished. Cancel a rented number separately to stop renewal.

[Phone setup](https://docs.sarvam.ai/voice-agents/deploy/telephony) · [Pricing](https://docs.sarvam.ai/voice-agents/pricing) · [Agent settings](https://docs.sarvam.ai/voice-agents/build/conversation-settings)

## Run the speech checks locally

Use Python 3.12 and the Sarvam SDK. The commands below assume you are in this folder.

```sh
python -m pip install sarvamai==0.1.52
```

Set `SARVAM_API_KEY` in the process environment or in a file named `.env` beside the script. Use one unquoted `NAME=value` per line. Never commit your key or recordings.

```sh
python greeting.py
python greeting.py --transcribe sru-demo.wav
```

The first command calls Bulbul v4 Flash and writes a Telugu greeting. The second sends that WAV to Saaras v4 and prints the transcript. Each command uses one model API request. Only submit audio you have permission to share. Use PCM WAV files of up to 30 seconds.

[Speech quickstart](https://docs.sarvam.ai/api/getting-started/quickstart)

## Optional inbound API control

Use this instead of the dashboard deployment step if you have the Voice Agents workspace credentials and a dedicated connected line. It does not buy numbers or create the agent. Add these settings to the ignored local `.env` file.

| Name | Value |
| --- | --- |
| `SARVAM_VOICE_API_KEY` | Voice Agents workspace key from Settings → API Key |
| `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID` | Organisation and workspace IDs from the dashboard |
| `SARVAM_APP_ID`, `SARVAM_APP_VERSION` | Demo agent ID and committed version number |
| `SARVAM_CONNECTION_ID` | Telephony connection ID |
| `SARVAM_DEMO_NUMBER` | Dedicated inbound number in +91 format |

```sh
python inbound.py preview
python inbound.py status
```

Preview is offline. Status checks for an existing assignment. For a new deployment, `python inbound.py activate` asks for confirmation before it enables paid inbound calls daily from 00:00 to 23:59 IST. Use the dashboard for a shorter window. Resuming an existing demo preserves its schedule. The script refuses a different agent or shared assignment. Use `python inbound.py pause` after testing. Confirm the actual status in the dashboard before retrying a failed request.

[Create a deployment](https://docs.sarvam.ai/api-reference/deployments/create)
