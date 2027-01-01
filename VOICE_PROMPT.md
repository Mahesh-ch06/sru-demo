# SRU Buddy voice improvement prompt

Improve the SRU Buddy **browser demo** as if you were helping a student on a call from Warangal. The student may speak Telugu, English, or both in the same sentence. They should be able to start once, speak, interrupt, correct you, ask a side question and pick up where they left off. They should know that Buddy is an AI assistant.

## Before changing the demo

1. Reproduce what a caller actually says. Check what the microphone captured, what the speech recogniser returned, which question the app answered, the evidence it used and how the answer sounded. Find the first step that went wrong.
2. Compare the current answer, a short verified lookup and a contextual Sarvam answer on the same questions. Challenge each with a correction, a two-part question and a short follow-up in the other language. Prefer a direct lookup for exact facts. Use contextual answers when a person needs an explanation or help weighing choices.
3. Check the public SRU Buddy source revision. Use only reviewed public university facts. Give scoped, current records priority over older summaries. Keep the live portal, student records, leads, authentication, fee rules and original scholarship service untouched. Never share credentials, a private invitation, a recording or a caller’s identity in source control.

## How the conversation should feel

- Answer the reason for the call first. If the student is worried, acknowledge the concern briefly and offer a practical next step. If they ask two things, address both. If one detail is missing, ask just one relevant question.
- Use the language of the current question. Keep the previous language for short names, numbers and ambiguous fragments. Use everyday Telugu with familiar campus terms. Keep English direct and warm. Vary the wording only where the meaning stays the same. Avoid constant greetings, repeated disclaimers and long lists.
- Keep the student in control. A question about a course is different from choosing it. Plain CSE is complete. Ask for a preferred name once, accept a skip, ask whether to check scholarships, and only then ask for marks. A direct fee question can be answered without a name. Preserve the course and estimates across interruptions. Corrections replace old answers.
- Distinguish an affordability concern from a request for a price. Quote only verified semester amounts. Preserve the difference between an estimate and approval, an overall placement figure and a branch result, and a historic example and a promise. Say what is unknown and identify a concrete way to check.
- Sound conversational without impersonating a person. Speak the answer, with natural pauses and clear numbers. Keep citations, long links, controls and diagnostics out of the voice. Give the microphone back promptly.
- Make the call screen clear on a small phone. Show whether Buddy heard the user, is looking something up or is speaking. Keep end call and mute accessible, keep earlier answers readable, and support text if the microphone is unavailable.

## Release check

Use the same scorecard for every approach. Accuracy, privacy and the caller’s language are mandatory. Then compare relevance, continuity, clarity and time to first audio. Discard any approach that invents a fact, silently changes the course, assumes consent, repeats a question already answered or exposes private details.

Try “నాకు ఫీ పే చేయడానికి పైసలు లేవు. ఎలా చదవాలి?”, “Why should I choose SRU for CSE?”, “What about the hostel food?”, “మరి ఆదివారం?”, “I meant ECE”, “1000-కి 920”, and “Can you say that again in Telugu?” Include unclear speech, a caller declining help and questions outside the available evidence.

Run the existing tests and add a test for each failure found. Verify mobile and desktop layouts and test the deployed demo with synthetic voice. Report what was actually measured, any remaining gaps and the source snapshot. Keep paid phone activation off.
