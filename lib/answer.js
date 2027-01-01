import { policyFor } from './merit.js';
import { dialogue, prepareTurn } from './dialogue.js';
import { remember, restore } from './call.js';
import { respond, languageFor } from './sarvam.js';
import { guidanceReply, withoutBirthDate } from './admissions.js';
import { supportReply } from './support.js';
import { normalize } from './tuition.js';
import { queryInfo } from './retrieval.js';

const speedOf=s=>/slower|slow down|slowly|నెమ్మదిగా|మెల్లగా|స్లోగా|slow ga/.test(s)?'slow':
  /faster|speed up|వేగంగా|ఫాస్ట్ గా|fast ga/.test(s)?'fast':
  /normal (?:pace|speed)|మామూలుగా/.test(s)?'normal':undefined;
const repeat=/^(?:please |could you |can you |okay |sorry |will you |దయచేసి )*(?:repeat(?: (?:that|it|that answer|your (?:answer|reply)|the last (?:answer|thing you said)))?|say (?:that|it) again|say (?:that|it)|what did you say|one more time|again|come again|i didn t catch that|i missed that|మరొకసారి|ఓసారి|మళ్ళీ|మళ్లీ|ఇంకోసారి|మరలా|ముందు చెప్పింది|మళ్ళి|మళ్లి|malli)(?: (?:please|slowly|slower|a bit slower|in (?:telugu|english)|తెలుగు ?లో|ఇంగ్లీష్ ?లో|నెమ్మదిగా|మెల్లగా|చెప్పండి|చెప్పు|చెప్పవా|చెప్పారా|cheppu|cheppandi))*$/;
const languageOnly=/^(?:please |can you |could you )*(?:(?:speak|answer|reply|tell me|say that|switch to|switch|explain it) )?(?:in )?(?:telugu|english|తెలుగు|ఇంగ్ల[ీి]ష్|ఇంగ్లిష్)(?:లో| lo| లో)?(?: (?:చెప్పు|చెప్పండి|చెప్పవా|cheppu|cheppandi|please|again|మళ్లీ))*$/;
const rateOnly=/^(?:(?:please|a|bit|little|could|can|you|speak|talk|say|that|it|go|more|keep|your|voice|at|slightly|the|in) )*(?:slow down|slowly|slower|speed up|faster|normal speed|normal pace)(?: please)?$|^(?:కొంచెం |కాస్త |konchem )?(?:నెమ్మదిగా|వేగంగా|మామూలుగా|మెల్లగా|స్లోగా|ఫాస్ట్ గా|fast ga|slow ga)(?: మాట్లాడండి| మాట్లాడవా| మాట్లాడు| చెప్పండి| చెప్పు| cheppu)?$/;
const assisted=new Set(['information','detail','address','travel','campusHelp','hostel']);
const infoAreas=new Set(['library','curfew','hostel','food','mess','placement','classes','attendance','events','life','bus','labs','research','ranking','pathways','phd','founder','startup','sports']);
function twoQuestions(text,previous){
  // A list of interests, a correction or a single calculation is one turn.
  if(/(?:fees?|tuition|scholarship|marks|admission|afford|money|pay|comparison|difference|compare|ఫీజు|ఫీస్|మార్కులు|స్కాలర్|డబ్బు|పైసలు|తేడా)/i.test(text)) return;
  const pair=text.split(/\s+(?:and(?: also)?|also|as well as|అలాగే|మరియు|ఇంకా)\s+|\?\s+(?=[A-Za-z\u0c00-\u0c7f])/i);
  if(pair.length!==2 || pair.some(v=>v.trim().length<4)) return;
  const topics=pair.map(q=>queryInfo(q).topic);
  if(topics[0]===topics[1] || !topics.every(t=>infoAreas.has(t))) return;
  const parts=pair.map(q=>prepareTurn(q,[],previous));
  if(!parts.every(p=>assisted.has(p.next.topic))) return;
  return {pair,parts};
}
function combine(a,b){
  const sources=[...new Map([...a.sources,...b.sources].map(s=>[s.href,s])).values()].slice(0,4);
  return {text:a.text+' '+b.text,sources,publicPhrase:!!a.publicPhrase&&!!b.publicPhrase};
}

async function answer(text,lang,history,memory,signal) {
  const both=twoQuestions(text,memory);
  if(both) {
    const results=await Promise.all(both.pair.map((q,i)=>respond(q,lang,history,signal,both.parts[i])));
    if (results.every(r=>r && !r.privateTurn && !r.options?.length && !r.text.endsWith('?')) &&
        results[0].text.length+results[1].text.length<760)
      return {reply:combine(...results),next:both.parts[1].next};
  }
  const context=prepareTurn(text,history,memory);
  return {reply:await respond(text,lang,history,signal,context),next:context.next};
}

// Recreate private quotes from validated calculator inputs. Never send
// a previous estimate, a name or a mark to the free-form translation model.
function replayPrivate(previous,lang) {
  const j=previous.journey||{};
  if(previous.topic==='entry' && policyFor(previous.program)?.confirmed)
    return dialogue('',lang,[],{next:previous});
  if(previous.topic==='guidance' && j.step &&
     (j.step!=='result'|| Number.isFinite(j.score)) &&
     (j.step==='course' || j.program?.course))
    return guidanceReply(previous,lang==='te-IN');
  if(previous.topic==='support' && previous.help &&
    (previous.help!=='offer'||j.program?.course)) return supportReply(previous,lang==='te-IN');
}

// The browser and a future phone adapter each own session isolation and speech.
export async function answerTurn({text,detected,history=[],memory},signal,onHeard) {
  const utterance=withoutBirthDate(text.slice(0,800));
  const s=normalize(utterance).replace(/[’']/g,' ');
  const last=history.at(-1);
  const lang=languageFor(utterance,detected,last?.lang);
  onHeard?.({text:utterance,lang});
  const previous=restore(memory||{});
  const requested=speedOf(s);
  const rateChange=requested && (rateOnly.test(s)||repeat.test(s));
  const speed=rateChange?requested:['slow','fast'].includes(memory?.speed)?memory.speed:'normal';
  let reply,next=previous;
  const prior=restore(memory?.before||{});
  const control=rateChange || repeat.test(s) || languageOnly.test(s);
  const before=control?prior:previous;
  if (rateChange && rateOnly.test(s) && !/say that|say it|చెప్పు|చెప్పండి/.test(s)) {
    const response={
      slow:['Sure, I’ll slow down.','తప్పకుండా, ఇక నుంచి నెమ్మదిగా మాట్లాడతాను.'],
      fast:['Sure, I’ll speak a little faster.','సరే, కాస్త వేగంగా మాట్లాడతాను.'],
      normal:['Sure, back to my usual speed.','సరే, మామూలుగా మాట్లాడతాను.']
    };
    reply={text:response[speed][lang==='te-IN'?1:0],sources:[],publicPhrase:true,privateTurn:true};
  } else if (repeat.test(s) || languageOnly.test(s)) {
    reply=replayPrivate(previous,lang);
    const earlier=history.findLast(item=>item.user);
    if(!reply && memory?.canRestate!==false && earlier?.user && !repeat.test(normalize(earlier.user)) && !languageOnly.test(normalize(earlier.user))) {
      // Re-answer the actual question in the requested language. The user's
      // command is never substituted for the question or treated as consent.
      const origin={...memory,focus:prior.focus,aboutBranch:prior.aboutBranch,subject:prior.subject,figure:prior.figure,group:prior.group};
      reply=(await answer(withoutBirthDate(earlier.user),lang,history.slice(0,history.indexOf(earlier)),origin,signal)).reply;
    }
    reply??={text:lang==='te-IN'?'తప్పకుండా. ఏ విషయం గురించి చెప్పాలి?':'Of course. What would you like me to explain?',sources:[],publicPhrase:true};
    reply={...reply,privateTurn:true};
  } else {
    ({reply,next}=await answer(utterance,lang,history,memory,signal));
  }
  const shortAnswer=next.topic==='guidance' && ['name','offer','marks'].includes(next.journey?.step);
  const recall={focus:before.focus,aboutBranch:before.aboutBranch,subject:before.subject,figure:before.figure,group:before.group};
  const privateTurn=reply.privateTurn||reply.publicPhrase===false;
  const canRestate=control?memory?.canRestate!==false:!privateTurn;
  return {...reply,lang,shortAnswer,speed,memory:{...remember(next),speed,before:recall,canRestate},privateTurn};
}
