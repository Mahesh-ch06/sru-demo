# SRU Buddy voice demo

This repository contains a standalone English and Telugu browser assistant. It uses Sarvam for speech recognition, conversation, language repair and spoken audio. The browser demo needs no rented number, ChatGPT model or access to the live university portal. Sarvam usage consumes credits.

## Start a browser call

1. Use Node.js 24. Put `SARVAM_API_KEY` in the server environment or in an ignored `.env` file at the project root. There are no npm packages to install.
2. Run `npm start` and open [localhost](http://localhost:3000) on that computer. Use HTTPS on a phone. If the demo is protected, use a seven-day invitation link or paste its demo code into the welcome screen. Keep the link private. Never paste a Sarvam key in the browser.
3. Tap **Start call** once and allow microphone access. Wait for **Listening**, speak normally, and pause briefly. Speak again after a reply or interrupt it. **Mute** suspends input and **End call** releases the microphone. Text entry also works without a microphone.
4. Try “Hi Buddy, ఎలా ఉన్నావు?”, “Where is SR University?” and “How do I reach it by train?” in the same call.

Use current Chrome or Safari in a normal browser tab. If an in-app browser cannot access your microphone, open the same call link in the system browser. Check site permissions, device input and media volume. Headphones can help with echo.

## What happens during a call

The microphone stays open during the call. A local detector sends individual utterances as mono 16 kHz WAV after 420 to 500 ms of quiet, with a 23-second cap per turn. An AudioWorklet captures audio, with a fallback for browsers that lack worklets. The browser receives the transcript and answer, then queues 24 kHz PCM audio as it arrives. It also supports a single WAV reply when streaming is unavailable. A brief resumption while recognition is pending can rejoin a split question. Speech during playback stops the response when the detector hears sustained input. Network latency and echo cancellation vary by device.

The server uses [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), Sarvam's conversation model and Bulbul. Each turn starts with automatic language detection. For an unexpected Indic script it retries in Telugu. A reply in the wrong script triggers a [translation check](https://docs.sarvam.ai/api-reference/text/translate-text). Only links from [the university notes](lib/university.js) can appear as references.

For a fee question, the server asks for the course and, for B.Tech, the branch before quoting standard tuition. It uses the caller’s own recent words to resolve follow-ups. The [tuition table](lib/tuition.js) uses the university’s [published semester fees](https://sru.edu.in/fee-scholarship/). With no study year specified, it quotes first-year tuition. Other charges and scholarships are separate. Verify rates for the relevant intake before relying on them. A small in-memory cache holds audio only for fixed public replies. It never caches microphone input or free-form model replies.

The notes are a small dated snapshot of public SRU pages. This is prompt grounding. There is no model training or connection to the official SRU Buddy database, Gemini or student records. Recheck fees, deadlines and availability against the linked sources. Treat answers as guidance. Never share personal or financial information here.

The app sends speech, text and up to six previous exchanges to Sarvam through the server. It does not save audio or transcripts to a database. Provider processing policies apply. The browser retains displayed text in the tab until cleared or reloaded. Ending a call resets follow-up context.

## Deploy on Vercel

Use the repository root with the Other preset, Node 24, and the included `vercel.json`. Set `SARVAM_API_KEY` and a random `DEMO_ACCESS_CODE` as **sensitive** server environment variables for the intended deployment environment. Redeploy after changing either value. Do not use a public client prefix for these variables. Keep the link private and rotate the demo code to revoke shared access. Without a demo code any visitor can spend credits. The per-instance request limit is only a basic safeguard. Add authenticated access and a durable rate limit before offering this to a larger audience.

Generate a private, seven-day invitation on the owner’s machine using the same random, high-entropy `DEMO_ACCESS_CODE` as the Vercel demo. Run the following from the project directory.

```sh
node --env-file=.env --input-type=module -e "import {invitation} from './lib/access.js'; console.log('/join/' + invitation())"
```

Append the resulting path to the demo origin. Treat it as a temporary credential and keep it out of public channels. The text after `/join/` can also be pasted into the demo code field. The server issues a secure browser cookie that expires with the invitation. The link works even if the browser strips URL fragments. Old private links still work. Rotate `DEMO_ACCESS_CODE` and redeploy to revoke existing invitations and sessions.

Run `npm test` for offline checks of turn detection, request validation, language switching, response handling and source links. Use synthetic speech and verify the hardware microphone on your own devices before a live demonstration.

## Optional phone demo

The separate Python tools below test standalone speech and Sarvam's paid inbound telephone service. Deploying the browser app does not activate a number.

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
