import { prepareTurn } from './dialogue.js';
import { remember } from './call.js';
import { respond, languageFor } from './sarvam.js';
import { withoutBirthDate } from './admissions.js';

// Transport-independent. The browser or a future authenticated phone adapter
// owns session isolation, input limits and speech. Never share state across calls.
export async function answerTurn({text,detected,history=[],memory},signal,onHeard) {
  const lang=languageFor(text,detected,history.at(-1)?.lang);
  const utterance=withoutBirthDate(text.slice(0,800));
  onHeard?.({text:utterance,lang});
  const context=prepareTurn(utterance,history,memory);
  const reply=await respond(utterance,lang,history,signal,context);
  const shortAnswer=context.next.topic==='guidance' && ['name','offer','marks'].includes(context.next.journey?.step);
  return {...reply,lang,shortAnswer,memory:remember(context.next),
    privateTurn:reply.privateTurn || reply.publicPhrase===false};
}
