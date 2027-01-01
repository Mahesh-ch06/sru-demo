import {test} from 'node:test';
import assert from 'node:assert/strict';
import {answerTurn} from '../lib/answer.js';
import {speak,streamSpeech} from '../lib/sarvam.js';
import {decodeTurn} from '../api/voice.js';
import bundle from '../lib/handbook.generated.json' with {type:'json'};

function call(t){
  let memory;
  const history=[];
  t.mock.method(globalThis,'fetch',()=>assert.fail('Expected a verified local answer'));
  return async text=>{
    const input=decodeTurn(JSON.parse(JSON.stringify({text,history,memory})));
    const answer=await answerTurn(input,AbortSignal.timeout(1200));
    memory=answer.memory;
    history.push({user:answer.privateTurn?'':text,answer:answer.privateTurn?'':answer.text,lang:answer.lang});
    if(history.length>6) history.shift();
    return answer;
  };
}

test('talking about CSE does not select a course or push a specialisation',async t=>{
  const ask=call(t);
  const reason=await ask('Why should I choose S.R.U. for C.S.E.?');
  assert.match(reason.text,/CSE.*labs and projects/);
  assert.doesNotMatch(reason.text,/electronics|ML|which/i);
  assert.equal(reason.memory.journey.program,undefined);
  assert.match((await ask('Can you give me one more reason?')).text,/Coding Club/);
  const replay=await ask('Can you say that again in Telugu?');
  assert.equal(replay.lang,'te-IN');
  assert.match(replay.text,/కోడింగ్ క్లబ్/);
  assert.match((await ask('మళ్ళీ తెలుగు లో చెప్పండి')).text,/కోడింగ్ క్లబ్/);
  assert.match((await ask('What else?')).text,/SRiX/);
  assert.match((await ask('Tell me more')).text,/PRAGATHI/);
  const choosing=await ask('I want to join regular CSE');
  assert.equal(choosing.memory.journey.step,'name');
  assert.equal(choosing.memory.journey.program.course,'CSE');
});

test('mixed Telugu food follow-up stays on the menu, with no guesses about Sunday',async t=>{
  const ask=call(t);
  assert.match((await ask('Hostel food ఎలా ఉంటుంది?')).text,/నాలుగు/);
  const sunday=await ask('మరి ఆదివారం.');
  assert.equal(sunday.lang,'te-IN');
  assert.match(sunday.text,/మెనూ.*లేదు/);
  assert.doesNotMatch(sunday.text,/వేడి నీరు|గంటలు|[0-9]|కర్ఫ్యూ/);
  assert.match((await ask('What about the canteen?')).text,/Day scholars/);
  assert.match((await ask('Do they serve biryani?')).text,/Hyderabadi chicken/);
  assert.match((await ask('Does the hostel fee include meals?')).text,/four meals.*canteen.*separate/);
  assert.match((await ask('Do they serve breakfast?')).text,/7:30 to 8:30 AM/);
  const weekend=await ask('What about on weekends?');
  assert.match(weekend.text,/Breakfast.*can’t confirm/);
  assert.doesNotMatch(weekend.text,/dinner|seniors|curfew/);
  assert.match((await ask('How late can seniors return to the hostel?')).text,/9:00 PM.*9:30 PM/);
});

test('branch-specific recruiters are scoped examples and never change a chosen programme',async t=>{
  const ask=call(t);
  await ask('CSE');
  const cse=await ask('Which companies recruit for CSE?');
  assert.match(cse.text,/CSE.*Microsoft.*may vary/);
  assert.match(cse.sources[0].href,/placement_brochure/);
  const ece=await ask('What about ECE?');
  assert.match(ece.text,/ECE.*Accenture.*Flipkart/);
  assert.doesNotMatch(ece.text,/Microsoft/);
  assert.equal(ece.memory.journey.program.course,'CSE');
  assert.match((await ask('What about MBA?')).text,/MBA and BBA together/);
  assert.match((await ask('Who recruits ECE students?')).text,/Accenture/);
});

test('two independent questions get one answer with both sources',async t=>{
  const ask=call(t);
  const both=await ask('Can you tell me about CSE placements and hostel timings?');
  assert.match(both.text,/Microsoft.*First years.*seniors/);
  assert.ok(both.sources.length>=2);
  assert.equal(both.memory.subject,'curfew');
});

test('the aid journey preserves consent, corrections and per-semester quotes through replay',async t=>{
  const ask=call(t);
  await ask('CSE');
  assert.equal((await ask('Skip')).memory.journey.step,'offer');
  assert.equal((await ask('Repeat that in Telugu')).memory.journey.step,'offer');
  assert.equal((await ask('అవును')).memory.journey.step,'marks');
  assert.match((await ask('920')).text,/1,41,500/);
  await ask("I'm actually interested in ECE instead");
  const result=await ask('Can you repeat the last thing you said in Telugu?');
  assert.equal(result.lang,'te-IN');
  assert.match(result.text,/ఈసీఈ.*1,17,000.*97,000/);
  assert.doesNotMatch(result.text,/ఏడాది|సంవత్సర|సీఎస్/);
  assert.ok(result.privateTurn);
  assert.equal((await ask('Can you speak a bit slower?')).speed,'slow');
  const second=await ask('What is my second semester fee?');
  assert.equal(second.speed,'slow');
  assert.match(second.text,/97,000/);
  assert.equal((await ask('వేగంగా మాట్లాడు')).speed,'fast');
  assert.equal((await ask('Normal speed please')).speed,'normal');
});

test('a repeat after a private eligibility check never answers an earlier public question',async t=>{
  const ask=call(t);
  await ask('How do I pay the fee?');
  const eligibility=await ask('Can I join CSE with 35%?');
  assert.ok(eligibility.privateTurn);
  assert.match(eligibility.text,/below the 55%/);
  const replay=await ask('మళ్లీ చెప్పండి');
  assert.match(replay.text,/55%.*తక్కువ/);
  assert.doesNotMatch(replay.text,/SRAAP|UPI/);
});

test('financial difficulty, payment methods and concessions need different responses',async t=>{
  const ask=call(t);
  const support=await ask('నాకు ఫీ పే చేయడానికి పైసలు లేవు. ఎలా చదవాలి?');
  assert.match(support.text,/ఇబ్బంది.*స్కాలర్/);
  assert.doesNotMatch(support.text,/₹|యూపీఐ/);
  const sibling=await ask('What if my brother studies at SRU? Is there a concession?');
  assert.match(sibling.text,/sibling concession.*verify/);
  assert.match((await ask('How many concessions can I combine?')).text,/up to two.*one/);
  assert.match((await ask('Can I pay by UPI?')).text,/SRAAP.*UPI/);
  assert.match((await ask('What is the PhD tuition?')).text,/60,000 per semester.*35,000/);
});

test('videos are links only and Buddy identifies itself as an AI',async t=>{
  const ask=call(t);
  const tour=await ask('Show me a campus tour video');
  assert.ok(tour.sources.length>0);
  for(const link of tour.sources) assert.match(link.href,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  assert.doesNotMatch(tour.text,/http/);
  assert.match((await ask('Are you human?')).text,/AI voice assistant/);
  assert.equal(bundle.pages.filter(p=>p.id?.startsWith('concession.')&&p.id!=='concession.conditions').length,15);
  assert.ok(bundle.reference.videos.length>=80);
});

test('Sarvam speech retains the same speaker and separates cached speeds',async t=>{
  const calls=[];
  const saved=process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY='offline-test';
  t.after(()=>{if(saved===undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY=saved;});
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    calls.push(JSON.parse(init.body));
    return url.endsWith('/stream')?new Response(new Uint8Array(12400).fill(4),{headers:{'content-type':'audio/pcm'}}):Response.json({audios:['clip']});
  });
  const signal=AbortSignal.timeout(1000);
  await speak('Ready','en-IN',signal);
  await speak('చెప్పండి','te-IN',signal);
  const speakAt=speed=>streamSpeech({publicPhrase:true,text:'Welcome to campus',speed},'en-IN',()=>{},signal);
  await speakAt('slow');
  await speakAt('slow');
  await speakAt('fast');
  assert.equal(calls.length,4);
  assert.equal(new Set(calls.map(r=>r.speaker)).size,1);
  assert.ok(calls[2].pace<calls[0].pace && calls[0].pace<calls[3].pace);
});

test('Python experience is context, not a request to start over',async t=>{
  const ask=call(t);
  const idea=await ask('I know a little Python. What could I actually build with classmates at SRU?');
  assert.match(idea.text,/chatbot.*AI and ML Club.*Python/);
  assert.ok(idea.sources.length);
  assert.match((await ask('How do we start?')).text,/questions.*Python code/);
  const te=await ask('నాకు పైథాన్ కొంచెం వచ్చు. ఫ్రెండ్స్‌తో కలిసి ఏ ప్రాజెక్ట్ చేయొచ్చు?');
  assert.match(te.text,/చాట్‌బాట్.*పైథాన్/);
  assert.match((await ask('I know Python. What else does SRU teach in CSE?')).text,/algorithms.*databases/);
  assert.match((await ask('I know Python. Do I need a laptop on day one?')).text,/can’t confirm a laptop/);
});

test('advising a student about CSE and ECE keeps a pending scholarship intact',async t=>{
  const ask=call(t);
  await ask('CSE');
  await ask('Skip');
  await ask('Yes');
  const comparison=await ask('I know some coding but also enjoy electronics. Should I do ECE or CSE?');
  assert.match(comparison.text,/CSE.*software.*ECE.*circuits/);
  assert.equal(comparison.memory.journey.program.course,'CSE');
  assert.equal(comparison.memory.journey.step,'marks');
  assert.match((await ask('920')).text,/30%.*CSE/);
});

test('a listed activity never establishes permission or team eligibility',async t=>{
  const ask=call(t);
  assert.match((await ask('Can I use Python for a class project?')).text,/instructor.*confirm/);
  assert.match((await ask('I like cricket. Can I join a team even if I live off campus?')).text,/can’t confirm.*selection/);
  assert.match((await ask("I'm a beginner. Is there a coding club?")).text,/weekly practice sessions.*beginners/);
});
