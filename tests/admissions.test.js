import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue} from '../lib/dialogue.js';
import {estimate, readMarks} from '../lib/merit.js';
import {normalize, selection} from '../lib/tuition.js';
import {languageFor, respond} from '../lib/sarvam.js';
import {conversation, decodeTurn} from '../api/voice.js';
import {encode, wavBytes} from '../public/speech.js';

function talk(...turns) {
  const history = [];
  for (const user of turns) {
    const lang = languageFor(user, undefined, history.at(-1)?.lang);
    const reply = dialogue(user,lang,history);
    assert.ok(reply,'Unexpected model fallback on '+user);
    assert.doesNotMatch(reply.text,/undefined|null|₹3,40,000|per year|a year|annual|ఏటా|సంవత్సరానికి/);
    history.push({user,lang,answer:reply.text,...reply});
  }
  return history;
}
const last = (...users) => talk(...users).at(-1);
const start = ['CSE','Anjali Rao','Yes, please'];

test('plain CSE is complete and leads to one optional name question', () => {
  for (const user of ['CSE','C.S.E.','plain CSE','Computer Science and Engineering',
    'I want to join only in CSE','I just want CSE, not AI or machine learning',
    'సీ ఎస్ ఈ','నేను CSEలో చేరాలి','నాకు సీఎస్‌ఈ మాత్రమే కావాలి, ఏఐ ఎంఎల్ కాదు','Naku CSE matrame kavali']) {
    const answer = last(user);
    assert.match(answer.text,/full name|పూర్తి పేరు/,user);
    assert.equal(answer.text.match(/\?/g).length,1);
    assert.doesNotMatch(answer.text,/₹|speciali[sz]|machine learning|\bML\b|ఎంఎల్|స్పెషలైజేషన్|scholar|మార్కు/i);
    assert.equal(selection(normalize(user)).special,false);
  }
  assert.match(last('BTech','CSE','no specialisation please').text,/call you/);
  assert.match(last('What is plain CSE?').text,/programming/);
  assert.match(dialogue('Tell me about CSE placements','en-IN').text,/CSE.*Microsoft/);
});

test('answers the course question first, then remembers the name when the branch changes',()=>{
  const [,,cost,offer,marks,result] = talk('fees','B.Tech','CSE','My name is Sai Kumar','yes','920/1000');
  assert.match(cost.text,/₹1,70,000 per semester.*full name/);
  assert.match(offer.text,/Sai Kumar.*scholarship.*CSE/);
  assert.doesNotMatch(offer.text,/marks|₹/);
  assert.match(marks.text,/Intermediate/);
  assert.match(result.text,/30%.*₹1,41,500.*Semester 1.*₹1,21,500.*Semester 2/);
  assert.match(result.text,/verification/);
  assert.match(last(...start,'920','I meant ECE').text,/30%.*ECE.*₹1,17,000.*₹97,000/);
  assert.match(last('My name is Anjali, I want CSE').text,/Anjali.*scholarship/);
  assert.match(last('CSE','My name is Riya','Actually ECE').text,/scholarship.*ECE/);
  assert.match(last('CSE','I want to check my scholarship').text,/Intermediate/);
});

test('Telugu script, Roman Telugu, neutral names, voice numbers and language changes',()=>{
  const te = ['నాకు సీఎస్‌ఈలో చేరాలని ఉంది','Mahesh Reddy','అవును తెలుసుకోవాలనుంది'];
  const turns = talk(...te,'౯౨౦');
  assert.ok(turns.every(t=>t.lang==='te-IN' && /[\u0c00-\u0c7f]/.test(t.text)));
  assert.match(turns[1].text,/Mahesh Reddy.*స్కాలర్/);
  assert.match(turns[2].text,/ఇంటర్.*మార్కు/);
  assert.match(turns[3].text,/30%.*మొదటి సెమిస్టర్.*₹1,41,500.*రెండో సెమిస్టర్.*₹1,21,500/);
  assert.match(last(...te,'ఇంటర్‌లో 1000 కి 920 వచ్చాయి, ఫీజు ఎంత?').text,/₹1,41,500/);
  assert.match(last(...te,'ఇంగ్లీష్ లో చెప్పండి','I scored 850','తెలుగులో చెప్పండి').text,/25%.*మొదటి సెమిస్టర్/);
  assert.match(last(...te,'Can you tell me in English?').text,/Intermediate/);
  assert.match(last(...te,'920','English please').text,/Semester 2/);
  assert.match(last('Naku CSE kavali','Na peru Ravi','avunu telusukovalani undi','850').text,/సెమిస్టర్/);
  assert.match(last('CSE','నా పేరు దీప్తి','అవును, చెప్పండి','నాకు తొమ్మిది వందల యాభై మార్కులు వచ్చాయి').text,/30%/);
  assert.match(last(...start,'ninety two percent').text,/30%/);
});

test('declining, resuming, answering early, and correcting marks do not restart the flow',()=>{
  const decline = last('CSE','Skip','No scholarship please');
  assert.doesNotMatch(decline.text,/name|marks|₹|scholarship/i);
  assert.match(last('CSE','Skip','Not now','Check scholarship').text,/Intermediate/);
  assert.match(last('CSE','పేరు చెప్పను','అవును తెలుసుకోవాలనుంది').text,/ఇంటర్/);
  assert.match(last('CSE','Asha','yes I got 950').text,/30%/);
  assert.match(last('I got 94% and want CSE','Ravi').text,/30%/);
  assert.match(last('CSE','Sam','yes','I don’t know yet').text,/₹1,70,000 per semester/);
  assert.match(last(...start,'850','Sorry I meant 980').text,/40%.*₹1,24,500/);
  assert.match(last(...start,'850','What is the fee?').text,/₹1,50,000/);
  assert.match(last(...start,'850','My tuition only').text,/₹1,27,500 per semester/);
  assert.match(last(...start,'850','What’s included?').text,/enrolment.*exam/);
  assert.match(last(...start,'850','Does that include hostel?').text,/separate/);
  assert.match(last(...start,'Where is SRU?','How can I get there by train?','Thanks','continue','92%').text,/₹1,41,500/);
});

test('mark interpretation follows SRU Buddy and keeps eligibility separate from the award',()=>{
  for (const [raw,value] of [['12th 92%',92],['950 out of 1,000',95],['98.5 percent',98.5],
    ['855/1000',85.5],['తొంభై రెండు శాతం',92],['nine hundred and fifty out of one thousand',95]])
    assert.equal(readMarks(raw).score,value,raw);
  for (const raw of ['950/900','950/0','101%','-90','92% or 95%','9988776655','9.8 CGPA','10th 98%','850/']) {
    assert.doesNotMatch(last(...start,raw).text,/₹/,raw);
    assert.match(last(...start,raw,'920').text,/30%/);
  }
  const cse = selection('cse');
  for (const [score,percent] of [[55,0],[59.99,0],[60,10],[65,15],[70,20],[79.99,20],[80,25],[91.99,25],[92,30],[97.99,30],[98,40],[100,40]])
    assert.equal(estimate(cse,{score}).percent,percent);
  assert.equal(estimate(cse,{score:54.999}).below,true);
  assert.match(last(...start,'54.9%').text,/55% minimum/);
  assert.doesNotMatch(last(...start,'54.9%').text,/₹/);
  assert.match(last(...start,'58%').text,/below the merit.*₹1,92,500/);
  assert.match(last(...start,'BiPC 950').text,/requires MPC/);
  assert.doesNotMatch(last(...start,'BiPC 950').text,/₹/);
  assert.match(last(...start,'90%').text,/25%/);
  assert.match(last(...start,'CBSE 450').text,/30%/);
  assert.match(last(...start,'450','CBSE').text,/30%/);
  assert.match(last(...start,'ICSE 95%').text,/40%/);
  assert.match(last('MBA','Riya','Yes').text,/degree/);
});

test('voice API handles a full call with private clips, no chat round trips and working quick replies',async t=>{
  process.env.SARVAM_API_KEY = 'offline-test';
  const history = [], clips = [];
  let transcript;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if (url.endsWith('/speech-to-text')) return Response.json({transcript,language_code:'en-IN'});
    assert.ok(url.endsWith('/text-to-speech/stream'),url);
    clips.push(JSON.parse(options.body));
    return new Response(Buffer.alloc(6000),{headers:{'content-type':'audio/pcm'}});
  });
  const audio = encode(wavBytes(Array(30).fill(new Float32Array(320))));
  async function ask(utterance){
    transcript = utterance;
    const events = [];
    const turn = decodeTurn({audio,history,streamAudio:true});
    await conversation(turn,e=>events.push(e),AbortSignal.timeout(1000));
    assert.deepEqual(events.map(e=>e.type),['heard','reply','pcm','done']);
    const [,reply] = events;
    assert.equal(reply.lang,'te-IN');
    assert.equal(reply.privateTurn,true);
    history.push({user:utterance,answer:'',lang:reply.lang});
    return reply;
  }
  await ask('నాకు సీఎస్‌ఈ మాత్రమే కావాలి');
  const offer = await ask('Sai Kumar');
  const marks = await ask(offer.options[0]);
  assert.match(marks.text,/ఇంటర్/);
  const result = await ask('920');
  await ask('920');
  assert.equal(clips.length,5);
  assert.ok(clips.every(c=>c.language_code==='te-IN'));
  assert.match(clips.at(-1).text,/141500 రూపాయలు/);
  assert.match((await ask(result.options[1])).text,/₹1,19,000/);
  assert.equal(last('CSE').options[0],'Skip');
});

test('a model side question gets the selected course but no guided names or scores',async t=>{
  process.env.SARVAM_API_KEY = 'offline-test';
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    const prompt = JSON.parse(options.body).messages.at(-1).content;
    assert.match(prompt,/Selected course: CSE/);
    assert.doesNotMatch(prompt,/Anjali|920|1,41,500/);
    return Response.json({choices:[{message:{content:'CSE focuses on computing.'}}]});
  });
  const history = talk(...start,'920');
  const result = await respond('Can I use a personal laptop in class?','en-IN',history,AbortSignal.timeout(1000));
  assert.match(result.text,/computing/);
});

test('semester follow-ups use the discounted payable for that semester in both languages',()=>{
  const scored = [...start,'920'];
  for (const q of ['How much for the 2nd semester?', 'What about semester two?', 'రెండో సెమిస్టర్ ఫీజు ఎంత?']) {
    const second = last(...scored,q);
    assert.match(second.text,/₹1,21,500/);
    assert.doesNotMatch(second.text,/₹1,41,500|₹1,74,500/);
  }
  assert.match(last(...scored,'First semester fee?').text,/₹1,41,500/);
  assert.match(last(...scored,'what is the full year fee?').text,/Semester 1.*Semester 2/);
  assert.match(last('I got 82% can I get a scholarship?', 'CSE','Ravi').text,/25%.*₹1,50,000/);
});

test('corrections, exclusions and later semester requests cannot get a misleading estimate',()=>{
  assert.match(last('I am not interested in CSE').text,/branch/);
  assert.match(last('CSE','Ram','yes','850','No, I actually got 920').text,/30%/);
  assert.doesNotMatch(last(...start,'920','What about semester 3?').text,/₹/);
  assert.doesNotMatch(last(...start,'920','AC hostel fee for 2 sharing?').text,/₹/);
  assert.equal(last('Nenu CSE lo join avvali').lang,'te-IN');
});
