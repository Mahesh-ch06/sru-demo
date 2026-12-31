# sru-demo

A Telugu and English voice demo for SRU Buddy. One part tests speech from Python. The other uses a Sarvam Voice Agent to answer a dedicated phone number. The phone demo uses Sarvam’s managed conversation model. It has no connection to the live university portal, its Gemini service, the fee calculator or student records.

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
