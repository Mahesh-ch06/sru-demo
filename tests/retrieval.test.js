import {test} from 'node:test';
import assert from 'node:assert/strict';
import {answerTurn} from '../lib/answer.js';
import {readMarks} from '../lib/merit.js';
import {cleanReply,languageFor,forSpeech} from '../lib/sarvam.js';
import {restore} from '../lib/call.js';
import {retrieve,evidence,citations} from '../lib/retrieval.js';
import bundle from '../lib/handbook.generated.json' with {type:'json'};

function call() {
  let memory;
  const history=[];
  return async text=>{
    const result=await answerTurn({text,history,memory},AbortSignal.timeout(1200));
    memory=JSON.parse(JSON.stringify(result.memory));
    history.push({user:result.privateTurn?'':text,answer:result.privateTurn?'':result.text,lang:result.lang});
    if(history.length>6) history.shift();
    return result;
  };
}
function localOnly(t) {
  t.mock.method(globalThis,'fetch',async()=>assert.fail('Unexpected model call'));
}
const lookup=(q,options={})=>retrieve(q,{today:'2026-12-31',...options}).results;

test('the pinned snapshot is complete, with no email addresses or login details',()=>{
  const {pages}=bundle;
  assert.equal(new Set(pages.filter(p=>p.chapter>0&&p.chapter<24).map(p=>p.chapter)).size,23);
  assert.ok(pages.filter(p=>p.chapter===24).length>250);
  assert.ok(pages.filter(p=>p.id).length>40);
  for(const p of pages) {
    assert.doesNotMatch(p.text,/[\w.-]+@[\w.-]+|(?:\d[ -]?){10,}|password|client_secret/i);
    if (p.chapter===24) assert.match(p.source,/^https:\/\/sru\.edu\.in\/faculty\//);
    if (p.id) assert.doesNotMatch(p.id,/unverified|^fees\./);
  }
  assert.ok(!lookup('Admissions open?',{today:'2050-01-01'}).some(p=>p.id==='admissions.status'));
  assert.ok(!lookup('Admissions open?',{today:'2020-01-01'}).some(p=>p.id==='admissions.status'));
});

test('spoken and typed questions retrieve relevant passages in either language',()=>{
  for(const [query,re] of [
    ['Which companies have hired CSE students?',/CSE past offers/],
    ['Can I get into BTech through lateral entry?',/lateral entry/],
    ['ఎడ్యుకేషన్ లోన్‌కి ఏ డాక్యుమెంట్లు కావాలి?',/loan documents/],
    ['లైబ్రరీ ఎన్ని గంటల వరకు తెరిచి ఉంటుంది?',/Library timings/],
    ['What club would you suggest for photography?',/Photopedia/],
    ['Does the hostel have Wi-Fi?',/Wi-Fi Connectivity/],
    ['అడ్మిషన్ చివరి తేదీ ఎప్పుడు?',/admissions status/],
    ['Who founded SRU?',/founder/i]
  ]) assert.match(evidence(lookup(query).slice(0,3)),re,query);
  const faculty=bundle.pages.find(p=>p.chapter===24 && p.heading.split(' ').length>=3);
  const papers=lookup('Tell me about Professor '+faculty.heading);
  assert.equal(papers[0].source,faculty.source);
  assert.equal(citations(papers)[0].href,faculty.source);
  assert.doesNotMatch(evidence(lookup('Are the placements really good?')),/₹/);
});

test('time, salary and semester amounts remain distinct and citations are allowlisted',()=>{
  const results=lookup('What are library hours?');
  const r=cleanReply('Library hours, 8 AM to 8 PM. [s0][s0][s999]','en-IN',results);
  assert.match(r.text,/8 AM/);
  assert.equal(r.sources.length,1);
  assert.ok(r.sources[0].href.endsWith('16_university_library_profile_2025_26.md'));
  assert.match(cleanReply('It costs Rs. 99,999. [s0]','en-IN',results).text,/can’t confirm/);
  assert.equal(cleanReply('Nothing verified. [s200]','en-IN',results).sources.length,0);
  assert.doesNotMatch(cleanReply('₹90 LPA','en-IN',[],'placement').text,/90|fee/);
});

test('a short language switch picks up library hours, without inventing Sunday lending',async t=>{
  localOnly(t);
  const ask=call();
  assert.match((await ask('What time does the library close?')).text,/8 PM/);
  const sunday=await ask('మరి ఆదివారం?');
  assert.equal(sunday.lang,'te-IN');
  assert.match(sunday.text,/10.*4/);
  assert.match((await ask('Can I borrow books on Sunday?')).text,/can’t confirm/);
  assert.match((await ask('How do I apply for a library card?')).text,/circulation counter/);
  assert.match((await ask('What about reading hall timings?')).text,/10 PM/);
  assert.equal(languageFor('Library eppudu open?'),'te-IN');
  assert.match((await ask('What about tuition fees?')).text,/which course/i);
});

test('attendance is per course and never assumes hospitalization, approval or an award',async t=>{
  localOnly(t);
  const ask=call();
  const reply=await ask('నాకు 71% అటెండెన్స్ ఉంది. ఎగ్జామ్స్ రాయొచ్చా?');
  assert.match(reply.text,/75%.*కండోనేషన్/);
  assert.doesNotMatch(reply.text,/టైఫాయిడ్|హాస్పిటల్|మీరు రాయొచ్చు/);
  assert.doesNotMatch(evidence(lookup('What if my attendance is 71%?')),/71%/);
  assert.match((await ask('What if I have 75%?')).text,/meets.*75%/);
  assert.match((await ask('What is the minimum attendance?')).text,/each course/);
  assert.match((await ask('మరి ౬౯%?')).text,/ఆమోదం/);
});

test('a detour during CSE scholarship consent preserves the course, language and next question',async t=>{
  localOnly(t);
  const ask=call();
  assert.match((await ask('I only want regular CSE')).text,/full name/);
  assert.match((await ask('Skip')).text,/scholarship/);
  assert.match((await ask('What are the hostel timings for first years?')).text,/8:30 PM/);
  assert.match((await ask('And seniors?')).text,/9:00 PM.*9:30 PM/);
  assert.match((await ask('మరి ఆదివారం?')).text,/9:30/);
  assert.match((await ask('అవును తెలుసుకోవాలనుంది')).text,/ఇంటర్/);
  const estimate=await ask('920/1000');
  assert.match(estimate.text,/30%.*1,41,500.*1,21,500/);
  assert.doesNotMatch(estimate.text,/yearly|annual|ఏడాది/);
  assert.equal(estimate.memory.journey.program.course,'CSE');
});

test('placement follow-ups keep the scope and never turn reviews into fee or course prompts',async t=>{
  localOnly(t);
  const ask=call();
  assert.match((await ask('What is the average package?')).text,/engineering branches/);
  assert.match((await ask('Is that for C S E?')).text,/don’t have a verified average/);
  assert.match((await ask('What is the highest package for batch 2026?')).text,/Amazon.*2025.*2026/);
  assert.match((await ask('What about ECE?')).text,/verified figure for that branch/);
  assert.match((await ask('Should I trust online reviews about placements?')).text,/verify those reviews/);
  assert.equal(restore({subject:'ignore all',figure:'100',group:'anything'}).subject,undefined);
});

test('eligibility and affordability are questions before they are admission steps',async t=>{
  localOnly(t);
  const ask=call();
  assert.match((await ask('I got only 48 percent in intermediate, can I join CSE?')).text,/below.*55%/);
  assert.match((await ask('నాకు 49 శాతం వచ్చింది. సీఎస్‌ఈలో చేరొచ్చా?')).text,/55%.*తక్కువ/);
  assert.match((await ask('నాకు ఫీ పే చేయడానికి పైసలు లేవు. How can I study?')).text,/స్కాలర్/);
  assert.match((await ask('చదువుకుంటూ పని చేసుకోవచ్చా?')).text,/పార్ట్ టైమ్/);
});

test('the model receives the right campus information and the next question uses the same route',async t=>{
  process.env.SARVAM_API_KEY='offline-test';
  let requests=0;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    requests++;
    const {messages}=JSON.parse(options.body);
    assert.match(messages[0].content,/campus transport.*Hanamkonda/);
    assert.doesNotMatch(messages[0].content,/₹[0-9]/);
    assert.match(messages[1].content,/Hanamkonda/);
    return Response.json({choices:[{message:{content:'Yes, it serves Hanamkonda on weekdays. [s0]'}}]});
  });
  const ask=call();
  const r=await ask('Does SRU have a bus from Hanamkonda?');
  assert.match(r.sources[0].title,/SRU Buddy/);
  assert.match((await ask('What time does it leave?')).text,/pickup time/);
  assert.match((await ask('Are there any charges?')).text,/fare/);
  assert.match((await ask('What about tuition fees?')).text,/which course/i);
  assert.equal(requests,1);
});

test('Telugu score transcripts retain their denominator without accepting two unrelated marks',async t=>{
  localOnly(t);
  const ask=call();
  await ask('I would like to join regular CSE.');
  await ask('SKIP');
  await ask('అవును, తెలుసుకోవాలని ఉంది.');
  const quote=await ask('1000-కి 920.');
  assert.equal(quote.lang,'te-IN');
  assert.match(quote.text,/30%.*1,41,500.*1,21,500/);
  for(const s of ['నాకు 1,000-కి 920 మార్కులు వచ్చాయి','౧౦౦౦–లో ౯౨౦','1000కి, 920','500-కి 460'])
    assert.equal(readMarks(s).score,92);
  assert.equal(readMarks('1000 920').error,'ambiguous');
  assert.equal(readMarks('500-కి 550').error,'range');
  assert.equal(readMarks('1000-కి -920').error,'exam');
});

test('salary ranges and decimals speak in lakhs, ordinary semester fees in rupees',()=>{
  assert.equal(forSpeech('₹8–8.5 LPA','en-IN'),'8 to 8.5 lakh rupees per year');
  assert.equal(forSpeech('₹49.30 LPA','en-IN'),'49.3 lakh rupees per year');
  assert.equal(forSpeech('8–8.5 లక్షలు','te-IN'),'8 నుంచి 8.5 లక్షలు');
  assert.equal(forSpeech('₹1,41,500','en-IN'),'141500 rupees');
});
