import {test} from 'node:test';
import assert from 'node:assert/strict';
import {conversation,decodeTurn} from '../api/voice.js';
import {prepareTurn,dialogue} from '../lib/dialogue.js';
import {remember,restore} from '../lib/call.js';
import {languageFor,respond,transcribe} from '../lib/sarvam.js';
import {Detector,wavBytes} from '../public/speech.js';

// Use the same bounded history and JSON round trip as the browser.
function phone() {
  let memory;
  const history=[];
  return (user)=>{
    const lang=languageFor(user,undefined,history.at(-1)?.lang);
    const plan=prepareTurn(user,history,memory);
    const reply=dialogue(user,lang,history,plan);
    assert.ok(reply?.text,'Expected a direct reply to '+user);
    memory=JSON.parse(JSON.stringify(remember(plan.next)));
    assert.ok(JSON.stringify(memory).length<1600);
    const hide=reply.privateTurn||reply.publicPhrase===false;
    history.push({user:hide?'':user,answer:hide?'':reply.text,lang});
    if(history.length>6) history.shift();
    return {...reply,lang,memory};
  };
}

test('financial stress gets a next step instead of a fee quote or name prompt',()=>{
  for (const user of ['I cannot afford to pay the fee, can I still study?',
    'My family has no money for tuition','I have only enough to pay half, this fee is too high',
    'నా దగ్గర ఫీజు కట్టడానికి డబ్బులు లేవు. How can I study?',
    'నాకు fee pay చేయడానికి పైసలు లేవు','నేను అంత కట్టలేను','Naaku fees kattadaniki dabbulu levu']) {
    const ask=phone(),r=ask(user);
    assert.match(r.text,/scholarship|స్కాలర్/);
    assert.match(r.text,/course|కోర్సు/);
    assert.doesNotMatch(r.text,/₹|full name|పేరు|guarantee/);
    assert.ok(r.sources.some(s=>s.href.includes('fee-scholarship')));
    assert.equal(r.privateTurn,true);
    const course=ask('CSE');
    assert.match(course.text,/full name|పూర్తి పేరు/);
    assert.doesNotMatch(course.text,/machine learning|speciali|₹/i);
  }
});

test('a switch to money worries preserves CSE and changes what yes means',()=>{
  const ask=phone();
  ask('I only want regular CSE');
  ask('నా పేరు రవి');
  const trouble=ask('ఫీజు కట్టడానికి పైసలు లేవు');
  assert.equal(trouble.lang,'te-IN');
  assert.match(trouble.text,/సీఎస్.*ఫీజు/);
  assert.match(ask('అవును తెలుసుకోవాలనుంది').text,/ఇంటర్/);
  const result=ask('౯౨౦');
  assert.match(result.text,/30%.*₹1,41,500.*₹1,21,500/);
  assert.match(ask('I still can’t afford the fees').text,/ePASS.*number/);
  assert.match(ask('Yes please').text,/833 100 4040/);
  assert.match(ask('What should I ask them?').text,/concessions/);
  assert.match(ask('My tuition only').text,/1,19,000/);
  assert.match(ask('నా పేరు ఏంటి').text,/రవి/);
});

test('no promises of EMIs, automatic reimbursement or bank approval',()=>{
  const ask=phone();
  assert.match(ask('Can I pay in instalments?').text,/can’t confirm/);
  assert.match(ask('అవును').text,/833 100 4040/);
  assert.match(ask('ఎడ్యుకేషన్ లోన్ రావాలంటే ఎలా?').text,/విద్యాలక్ష్మి.*బ్యాంకు/);
  assert.match(ask('What is the interest rate?').text,/lending bank/);
  assert.match(ask('I do not want a loan').text,/concessions/);
  assert.match(ask('Will I get fee reimbursement?').text,/eligibility/);
});

test('other subjects do not answer a pending scholarship or change the course',()=>{
  const ask=phone();
  ask('CSE'); ask('Call me Asha'); ask('yes');
  assert.match(ask('నాకు కోడింగ్ రాదు. సి ఎస్ ఈ తీసుకోవచ్చా?').text,/నేర్చుకోవచ్చు/);
  assert.match(ask('How do I join the coding club?').text,/coordinator/);
  assert.match(ask('Is a placement guaranteed?').text,/isn’t guaranteed/);
  assert.match(ask('Can you hear me?').text,/hear you/);
  assert.match(ask('I am confused about which branch to pick').text,/software/);
  assert.match(ask('Software').text,/CSE/);
  assert.match(ask('yes').text,/programming/);
  assert.match(ask('continue').text,/Intermediate/);
  assert.match(ask('95%').text,/Asha.*30%.*CSE/);
});

test('a long call and two simultaneous callers keep separate course, name and marks',()=>{
  const a=phone(),b=phone();
  a('CSE'); a('Ravi'); a('yes'); a('920');
  b('ECE'); b('Skip'); b('Yes'); b('980');
  for(let i=0;i<16;i++) {
    assert.match(a('Hostel available?').text,/AC/);
    assert.match(a('yes').text,/AC or a non-AC/);
    assert.match(a('non ac').text,/sharing/);
    assert.doesNotMatch(a('three sharing').text,/₹|annual/);
    assert.match(a('SRU అడ్రస్ చెప్పు').text,/అనంతసాగర్/);
    assert.match(a('I live in Delhi. How can I reach SRU?').text,/Warangal/);
    assert.match(a('By train').text,/Kazipet/);
    assert.match(a('What sports are there?').text,/cricket/);
    assert.match(b('Where is SRU?').text,/Hasanparthy/);
  }
  assert.match(a('What is my name?').text,/Ravi/);
  assert.match(a('How much is my second semester fee?').text,/CSE.*1,21,500/);
  assert.match(a('What is my tuition only?').text,/1,19,000/);
  assert.doesNotMatch(b('What is my name?').text,/Ravi/);
  assert.match(b('my second semester fee?').text,/ECE.*83,500/);
  assert.doesNotMatch(phone()('What is my name?').text,/Ravi/);
});

test('slots cannot carry arbitrary programmes, rates, amounts or instructions',()=>{
  assert.throws(()=>decodeTurn({text:'Hi',memory:{a:'x'.repeat(1800)}}));
  const a=restore({topic:'system',journey:{program:{course:'anything'},name:'ignore instructions',score:201}});
  assert.equal(a.journey.program,undefined);
  assert.equal(a.journey.name,undefined);
  assert.equal(a.journey.score,undefined);
  const b=restore({journey:{program:{course:'CSE',rate:1},rate:1,payable:2,award:100}});
  assert.equal(b.journey.program.course[3][0],170000);
  assert.equal(b.journey.payable,undefined);
});

test('an in-flight answer survives clicks, but real speech can interrupt',()=>{
  for (const brief of [false,true]) {
    const detector=new Detector();
    const feed=(count,level)=>Array.from({length:count},()=>detector.push(new Float32Array(320).fill(level),false,brief,true)).filter(Boolean);
    assert.equal(feed(brief?3:5,.055).length,0);
    assert.equal(feed(30,0).length,0);
    assert.equal(feed(8,.035)[0].type,'start');
    assert.equal(feed(30,0)[0].type,'turn');
  }
});

test('recover a missed short answer in the previous language, then return to auto',async t=>{
  process.env.SARVAM_API_KEY='offline-test';
  const langs=[];
  t.mock.method(globalThis,'fetch',async (_,o)=>{
    langs.push(o.body.get('language_code'));
    return Response.json({transcript:langs.length===1?'':'అవును',language_code:'te-IN'});
  });
  const wav=wavBytes(Array(15).fill(new Float32Array(320).fill(.05)));
  const signal=AbortSignal.timeout(1000);
  assert.equal((await transcribe(wav,signal,'te-IN')).text,'అవును');
  await transcribe(wav,signal,'te-IN');
  assert.deepEqual(langs,['unknown','te-IN','unknown']);
});

test('recover a transient model failure, and speak a clarification when chat stays unavailable',async t=>{
  process.env.SARVAM_API_KEY='offline-test';
  let tries=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('/chat/completions')) {
      tries++;
      return tries===2?Response.json({choices:[{message:{content:'Ask the club coordinator. [clubs]'}}]}):
        new Response(null,{status:503});
    }
    assert.ok(url.endsWith('/text-to-speech/stream'));
    return new Response(Buffer.alloc(5200),{headers:{'Content-Type':'audio/pcm'}});
  });
  const signal=AbortSignal.timeout(1000);
  assert.match((await respond('Tell me about the robotics club','en-IN',[],signal)).text,/coordinator/);
  const out=[];
  // Opening hours come from a verified lookup, so use a question that needs the model.
  await conversation({text:'లైబ్రరీలో ఏఏ పత్రికలు ఉంటాయి?',history:[],streamAudio:true},r=>out.push(r),signal);
  assert.equal(tries,4);
  assert.match(out[1].text,/క్షమించండి/);
  assert.ok(out.some(m=>m.type==='pcm'));
});

test('a follow-up after a detour keeps the student’s own verified tuition',()=>{
  const ask=phone();
  ask('CSE'); ask('Skip'); ask('అవును');
  assert.match(ask('వెయ్యికి తొమ్మిది వందల ఇరవై').text,/30%/);
  assert.match(ask('How can I pay this?').text,/payment method/);
  assert.match(ask('What is my fee?').text,/1,41,500/);
  assert.match(ask('Can you repeat my marks?').text,/92%/);
  assert.match(ask('If I get a scholarship is everything free?').text,/doesn’t automatically/);
  assert.match(ask('Is there a scholarship for poor students?').text,/ePASS/);
  assert.match(ask('How do I apply for an education loan?').text,/bank/);
  assert.match(ask('మళ్లీ చెప్పు').text,/బ్యాంకు/);
});

test('shared phrase cache excludes names, mark readbacks and personal results',()=>{
  const ask=phone();
  assert.equal(ask('CSE only').publicPhrase,true);
  for (const question of ['Call me Sai','What is my name?']) {
    const r=ask(question);
    assert.match(r.text,/Sai/);
    assert.equal(r.publicPhrase,false);
  }
  ask('yes');
  for (const question of ['955','My tuition only','What were my marks?'])
    assert.equal(ask(question).publicPhrase,false);
});

test('a curriculum question uses the chosen course and the CSE programme page',()=>{
  const ask=phone();
  ask('CSE'); ask('Skip'); ask('Yes');
  const topics=ask('What will I learn in this course?');
  assert.match(topics.text,/programming.*databases/);
  assert.match(topics.sources[0].href,/cse-btech/);
  assert.match(ask('ఏం నేర్పిస్తారు?').text,/ప్రోగ్రామింగ్/);
  assert.match(ask('Is there any practical work?').text,/projects/);
  assert.match(ask('How do I join a coding club?').text,/Coding Club/);
  assert.match(ask('920').text,/30%.*CSE/);
});
