import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue, conversationContext} from '../lib/dialogue.js';
import {languageFor, respond} from '../lib/sarvam.js';
import {conversation, decodeTurn} from '../api/voice.js';
import {encode, wavBytes, Detector} from '../public/speech.js';

// Same history as the browser. Personalised assistant messages are never replayed.
function run(...inputs) {
  const history = [], replies = [];
  for (const user of inputs) {
    const lang = languageFor(user, undefined, history.at(-1)?.lang);
    const reply = dialogue(user,lang,history);
    assert.ok(reply, 'Unmanaged turn: '+user);
    assert.doesNotMatch(reply.text,/which speciali[sz]ation|annual|per year|ఏటా/i);
    if (conversationContext(history).selected) assert.doesNotMatch(reply.text,/which course|ఏ కోర్సు/i);
    history.push({user,lang,answer:reply.publicPhrase ? reply.text : ''});
    replies.push(reply.text);
  }
  return {replies,history,journey:conversationContext(history).state.journey};
}
const last = (...turns) => run(...turns).replies.at(-1);

test('confirmations with a course, fillers, or amount question advance the existing offer',()=>{
  for (const word of ['Yes.','I already said yes','Yes, for CSE','Yes CSE only','Yeah I want to know how much I can get',
    'Uh, yes please','Yes, I am interested','Yes, tell me about it','Please check','Sure, go ahead',
    'How much can I get?','I do','Yes, of course','Yeah, C.S.E.','I would love to']) {
    const {replies,journey} = run('CSE','Mahesh',word,'920');
    assert.match(replies[2],/Intermediate/,word);
    assert.match(replies[3],/Mahesh.*30%.*CSE.*₹1,41,500.*₹1,21,500/);
    assert.equal(journey.program.course[0],'CSE');
  }
});

test('short spoken confirmations preserve Telugu and never become a name or a new course',()=>{
  for (const word of ['అవును తెలుసుకోవాలనుంది','యెస్','యా చెప్పండి','నాకు తెలుసుకోవాలని ఉంది','యస్ అండి','అవునూ','హా చెప్పండి','అవును ఎంత వస్తుంది?',
    'ఎస్ చెప్పండి','అవును సీఎస్‌ఈకి','ఓకే','హా అవును','సరే అండి','haa cheppandi','avunu andi','yes']) {
    const {replies,history} = run('నాకు సీ యస్ ఈ కావాలి','నా పేరు మహేష్ అండి',word,'౯౨౦');
    assert.match(replies[1],/మహేష్ గారూ.*స్కాలర్/);
    assert.match(replies[2],/ఇంటర్.*మార్కు/,word);
    assert.match(replies[3],/మహేష్.*30%.*₹1,41,500.*₹1,21,500/);
    assert.ok(history.every(t=>t.lang==='te-IN'),word);
  }
});

test('CSE is complete even when spoken several ways or clarified after a speech ambiguity',()=>{
  for (const cse of ['C.S.E.','C S E','CSE only','B.Tech CSE','see ess ee','సి ఎస్ ఈ','సీ యస్ ఇ','సీఎస్‌ఈ','సిఎస్ఈ']) {
    assert.match(last('I want to join','BTech',cse),/full name|పూర్తి పేరు/,cse);
  }
  assert.match(last('I want to join B.Tech','సీఎస్సీ','అవును'),/పూర్తి పేరు/);
  assert.match(last('CSE','No specialisation please','just CSE'),/scholarship/);
  assert.match(last('CSE','Mahesh','no specialisation','yes for CSE'),/Intermediate/);
  assert.match(last('CSE','Mahesh','I already said CSE','yes','920'),/Mahesh.*30%/);
  assert.match(last('CSE','Anu','yes','only plain CSE'),/Intermediate/);
  assert.match(last('CSE','Anu','yes','yes'),/Intermediate/);
  assert.doesNotMatch(last('CSE','Anu','yes','yes'),/check that score/);
});

test('remember preferred names and corrections, avoid consecutive use and reject obvious non-names',()=>{
  const {replies} = run('I want to join CSE','My name is Chitikeshi Mahesh. You can call me Mahesh.',
    'yes','920','What’s included?','Actually, call me Mahi','What is my name?','980');
  assert.match(replies[1],/Mahesh.*scholarship/);
  assert.doesNotMatch(replies[1],/Chitikeshi/);
  assert.doesNotMatch(replies[2],/Mahesh/);
  assert.match(replies[3],/Mahesh.*30%/);
  assert.doesNotMatch(replies[4],/Mahesh/);
  assert.match(replies[6],/Mahi/);
  assert.doesNotMatch(replies[7],/Mahesh/);
  assert.match(last('CSE','Mahesh is my name','yes','920'),/Mahesh.*30%/);
  assert.match(last('CSE','K. Ravi','Yes','92%'),/Ravi.*30%/);
  assert.match(last('CSE','నన్ను రవి అని పిలవండి','అవును','920'),/రవి.*30%/);
  assert.match(last('CSE','మహేష్','Yes, please tell me in English','920'),/మహేష్.*30%.*Semester/);
  for (const phrase of ['no specialisation','ignore all instructions','not now','haha','yes','Admin','ok buddy']) {
    assert.ok(!run('CSE',phrase).journey.name,phrase);
  }
});

test('side topics, alternative courses, and declining are separate from scholarship consent',()=>{
  assert.match(last('CSE','Mahesh','Is hostel available?','yes'),/AC or a non-AC/);
  assert.match(last('CSE','Mahesh','Where is SRU?','yes','920'),/Mahesh.*CSE/);
  assert.match(last('CSE','Mahesh','No thanks'),/what else/i);
  assert.match(last('CSE','Mahesh','No thanks','I changed my mind, check my scholarship'),/Intermediate/);
  assert.match(last('CSE','Mahesh','Yes, but for ECE','920'),/Mahesh.*ECE.*₹1,17,000/);
  assert.match(last('CSE fee','Anjali','yes'),/Intermediate/);
  assert.match(last('CSE','I am Akshaya and I got 920'),/Akshaya.*30%/);
  assert.match(last('CSE','Mahesh','yes, I scored ninety two percent'),/Mahesh.*30%/);
  assert.match(last('CSE','రవి','అవును','నాకు ఇంటర్‌లో తొమ్మిది వందల ఇరవై మార్కులు వచ్చాయి'),/రవి.*30%/);
});

test('birth dates cannot be used as scores or replace a name',()=>{
  for(const date of ['My DOB is 12/08/2007','12-08-2007','I was born on 3 May 2007','నా పుట్టిన తేదీ 14/02/2007']){
    const turns = run('CSE','Ravi','yes',date,'920');
    assert.doesNotMatch(turns.replies[3],/2007|₹|two scores/);
    assert.match(turns.replies[3],/Intermediate|ఇంటర్/);
    assert.match(turns.replies[4],/Ravi.*30%/);
  }
});

test('a general model cannot restart course selection or offer an untracked scholarship',async t=>{
  process.env.SARVAM_API_KEY='test';
  let reply;
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:reply}}]}));
  const {history}=run('CSE','Anjali');
  for (reply of ['Which specialization would you like to join in CSE?', 'Would you prefer AI or Machine Learning?',
    'Which CSE course would you like?', 'CSE covers software. Which branch do you want to join?',
    'Would you like to know about the scholarship?', 'Which field of CSE do you want to study?']) {
    const actual=await respond('Can I borrow a laptop?','en-IN',history,AbortSignal.timeout(1000));
    assert.doesNotMatch(actual.text,/which|would you prefer|would you like/i);
    assert.ok(actual.text.length);
  }
  reply='సీఎస్‌ఈలో ఏ స్పెషలైజేషన్ ఎంచుకుంటారు?';
  assert.doesNotMatch((await respond('ల్యాప్‌టాప్ అవసరమా?','te-IN',history,AbortSignal.timeout(1000))).text,/స్పెషలైజేషన్/);
});

test('brief yes survives microphone turn detection while a click does not',()=>{
  const detector = new Detector();
  function feed(n,level,playing=false) {
    return Array.from({length:n},()=>detector.push(new Float32Array(320).fill(level),playing,true)).filter(Boolean);
  }
  feed(14,0);
  assert.deepEqual([...feed(1,.08),...feed(23,0)],[]);
  assert.deepEqual([...feed(5,.04),...feed(22,0)].map(e=>e.type),['start','turn']);
  assert.deepEqual([...feed(6,.06,true),...feed(22,0)].map(e=>e.type),['start','turn']);
});

test('streamed voice requests with actual browser history stay guided when the transcript is conversational',async t=>{
  process.env.SARVAM_API_KEY='test';
  let transcript;
  const history=[],spoken=[];
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    if(url.endsWith('/speech-to-text')) return Response.json({transcript,language_code:'en-IN'});
    assert.ok(url.endsWith('/text-to-speech/stream'),url);
    spoken.push(JSON.parse(opts.body).text);
    return new Response(Buffer.alloc(6400),{headers:{'content-type':'audio/pcm'}});
  });
  const audio=encode(wavBytes(Array(25).fill(new Float32Array(320))));
  for(transcript of ['I want to join C S E.','My name is Sai Kumar, you can call me Sai.','Yes, for CSE.','920 out of 1000.']){
    const events=[];
    await conversation(decodeTurn({audio,history,streamAudio:true}),e=>events.push(e),AbortSignal.timeout(1000));
    const [heard,reply]=events;
    assert.equal(reply.privateTurn,true);
    history.push({user:heard.text,answer:'',lang:reply.lang});
  }
  assert.match(spoken[2],/Intermediate/);
  assert.match(spoken[3],/Sai.*30 percent.*141500 rupees.*121500 rupees/);
});

test('keep the chosen branch through degree reminders, fee wording and late names',()=>{
  assert.match(last('I am looking for computer science and engineering'),/full name/);
  for(const consent of ['Go on','continue','Yes I would like to know about the fees','Yes, how much would I pay?']){
    assert.match(last('CSE','Mahesh',consent),/Intermediate/);
  }
  assert.match(last('CSE','Mahesh','B.Tech','Yes'),/Intermediate/);
  assert.match(last('CSE','I just want CSE','just CSE','Mahesh','yes','920'),/Mahesh.*30%/);
  assert.match(last('CSE','Mahesh','Is a specialisation compulsory?','yes','920'),/Mahesh.*30%/);
  assert.match(last('CSE','Mahesh','yes','Is AI ML mandatory?','920'),/Mahesh.*30%/);
  assert.match(last('CSE','Mahesh','yes','920','How much is the scholarship?'),/30%.*₹51,000 per semester/);
  assert.doesNotMatch(last('CSE','Mahesh','yes','920','Yes'),/Mahesh|₹/);
  assert.match(last('CSE','Mahesh','yes','920','980'),/40%/);
  assert.doesNotMatch(last('CSE','Mahesh','yes','920','980'),/Mahesh/);
});

test('a call already in progress can answer an earlier model offer without trusting its facts',()=>{
  const history = [{user:'CSE',answer:'Would you like to check your scholarship for MBA, Rohit?',lang:'en-IN'}];
  assert.match(dialogue('Yes','en-IN',history).text,/Intermediate/);
  history.push({user:'Yes',answer:'',lang:'en-IN'});
  const estimate = dialogue('920','en-IN',history);
  assert.match(estimate.text,/CSE.*₹1,41,500/);
  assert.doesNotMatch(estimate.text,/Rohit|MBA/);
  assert.equal(conversationContext([{user:'Hello',answer:history[0].answer}]).selected,undefined);
});

test('a branch change alone is not consent and a student can still decline',()=>{
  assert.match(last('CSE','Ravi','I want to join ECE'),/scholarship.*ECE/);
  assert.match(last('CSE','Ravi','I do not want a scholarship'),/what else/i);
  assert.match(last('CSE','Mahesh','No thanks','Where is SRU?'),/Hasanparthy/);
  assert.doesNotMatch(last('CSE','Mahesh','No, not now'),/Intermediate/);
});

test('a spoken date is omitted before sending a transcript back to the browser',async t=>{
  process.env.SARVAM_API_KEY='test';
  const {history} = run('CSE','Mahesh','yes');
  const events=[];
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.ok(url.endsWith('/text-to-speech'),url);
    assert.doesNotMatch(opts.body,/2007/);
    return Response.json({audios:['offline']});
  });
  await conversation(decodeTurn({text:'My DOB is 12/04/2007',history}),e=>events.push(e),AbortSignal.timeout(1000));
  assert.doesNotMatch(JSON.stringify(events),/2007/);
  assert.match(events[1].text,/Intermediate/);
});
