# SRU Buddy voice demo · 1 January 2027

## Follow-up on financial help and repeated questions

I reproduced the Telugu branch announcement after a short reply to a scholarship offer. The demo now keeps the course silently. It asks for clarification when the recogniser returns unclear initials. A phrase like “నన్ను చదివిస్తావా?” no longer becomes a nickname.

The conversation now distinguishes difficulty paying, asking Buddy to send money, asking about university support and asking for study help. It explains that Buddy cannot send money or pay tuition. If the caller accepts the offer of the [admissions number](https://admission.sru.edu.in/), the next reply gives the number. The caller can also ask what to say to the counsellor. [Concessions](https://sru.edu.in/fee-scholarship/) require university verification. The demo makes no commitment about approval or instalments.

The updated suite passed 90 tests. New cases check initials, Telugu and English requests, a spoken amount while a marks question is pending, and the meaning of “yes” after a change of topic. The original scholarship calculations and university portal are unchanged.

## What changed for the caller

The [working prompt](VOICE_PROMPT.md) came first. I compared the deployed answers against concise lookups and replies based on the conversation. I used the same questions and checked the source, the language, how much the student had to repeat and whether the next question made sense.

| What the caller says | What needed work | What the demo does now |
| --- | --- | --- |
| Why should I choose SRU for CSE? | The earlier reply asked the caller to choose between software and electronics. | Explains what a CSE student can build. Asking about CSE keeps the caller free to choose later. |
| One more reason? Then, repeat that in Telugu. | A short follow-up could lead to a course list or a new topic. | Explains the Coding Club and restates that same point in Telugu. |
| Hostel food ఎలా ఉంటుంది? మరి ఆదివారం? | The earlier answer went into hot-water timings. | Explains the meal policy. Acknowledges when the Sunday menu is unknown. |
| Which companies recruit for CSE? What about ECE? | A campus-wide list can suggest the wrong opportunities. | Uses the programme list in the 2026–27 brochure. A past example never guarantees an offer. |
| I can’t afford my fee. | Payment instructions would miss the student’s concern. | Acknowledges the problem and offers scholarship or concession help. The caller can skip a name and decide whether to check marks. |
| I know a little Python. What can I build with classmates? | The first release gave a beginner arithmetic exercise. | Suggests a small chatbot based on the AI and ML Club’s project examples. “How do we start?” gives the team a first step. |
| Actually, I meant ECE. | Repeating an earlier estimate after switching courses would be misleading. | Recomputes the estimate for ECE using the existing calculator. Repeats use validated inputs and show semester figures only. |

## Sources and limits

The demo reads [SRU Buddy revision 4930a02](https://github.com/Mahesh-ch06/University-AI/tree/4930a0200fcff823b4894bac86d2d6d3172b1d9d) at build time. The reviewed index has 715 entries, including 23 chapters, registry facts, faculty profiles, 15 concession categories and additional public guidance. The build also checks six approved write-ups and retains 82 official video links separately. Video links open only when the caller chooses one.

This snapshot has no access to private records, live schedules or application status. A new public revision requires review and a rebuild. The original portal and scholarship calculator remain unchanged. Sarvam handles speech and open questions. The [runtime prompt](lib/prompt.js) tells it to use the supplied evidence, state gaps and keep replies short. The app handles exact figures and scholarship consent separately.

## Checks and measurements

- The initial release passed all 83 tests available at the time. They cover language changes, consent, course corrections, typed and spoken turns, time-sensitive facts, interruptions, replay state and different speech speeds. Run `npm test` to repeat them.
- Chromium checks covered four screen sizes from 360 to 1280 pixels wide. A small-screen test exercised all 12 suggested questions in rotation, mute, unmute, replay, an interruption, end call and clearing. Replay did not send a new request.
- One simulated microphone call used four synthetic utterances with real Sarvam recognition and speech. It picked up the two English questions and two Telugu questions after one tap, then returned to listening. Physical microphone echo, mobile network delays and a full 20-minute session still need a device trial.

I also sent 11 synthetic questions through the deployed voice API at revision [8182575](https://github.com/Mahesh-ch06/sru-demo/commit/81825754e33faef8dc2a09b27dc7c122910efe5f). All returned audio. From sending the WAV to receiving the first audio packet, the median was 0.78 seconds and the range was 0.63 to 1.25 seconds. This sample used questions with direct answers. It excludes microphone capture, pause detection and time to play sound on a device. Startup and open questions can take longer.

A separate live check with a sample score of 920 showed that switching from CSE to ECE kept the score, recalculated both semester estimates and repeated the ECE figures in Telugu. Open questions about Python and team selection exposed two more issues. The follow-up changes distinguish a student’s experience from the question they ask and avoid assuming a facility guarantees team membership.

The same Sarvam speaker handles Telugu and English. The latest completed response can be replayed from this tab. End call releases microphone access and clears audio and call state. The transcript remains visible until cleared or the tab is closed. Avoid real personal data during a demo. No phone rental or inbound connection was enabled.
