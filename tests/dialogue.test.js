import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue} from '../lib/dialogue.js';
import {languageFor, respond, forSpeech} from '../lib/sarvam.js';

function ask(...turns) {
  const history=[];
  for (const user of turns) {
    const lang=languageFor(user,undefined,history.at(-1)?.lang);
    const result=dialogue(user,lang,history);
    assert.ok(result,'No direct reply to '+user);
    history.push({user,lang,answer:result.text,sources:result.sources});
  }
  return history.at(-1);
}

test('course and branch must come from the caller, one question at a time', async t=>{
  t.mock.method(globalThis,'fetch',async()=>assert.fail('No model needed for fee clarification'));
  for(const q of ['fees','How much is the tuition fee?', 'నాకు fee తెలుసుకోవాలి అనుంది','ఫీజు ఎంత','నాకు ఫీజు తెలుసుకోవాలని ఉంది','naaku fee telusukovali']) {
    const lang=languageFor(q);
    const first=await respond(q,lang,[{user:'Hi',answer:'Interested in CSE?',lang:'en-IN'}],AbortSignal.timeout(200));
    assert.match(first.text,/course|కోర్సు/);
    assert.doesNotMatch(first.text,/CSE|సీఎస్|₹|\d/);
    assert.equal(first.text.split('?').length,2);
    const second=ask(q,'B.Tech');
    assert.match(second.answer,/branch|బ్రాంచ్/);
    assert.doesNotMatch(second.answer,/₹|CSE|సీఎస్/);
  }
});
test('fees remember caller branch, period, change of branch and language',()=>{
  const steps=['నాకు fee తెలుసుకోవాలి అనుంది','బీటెక్','సీ ఎస్ ఈ'];
  assert.match(ask(...steps).answer,/₹1,70,000/);
  const next=ask(...steps,'per semester?');
  assert.equal(next.lang,'en-IN');
  assert.match(next.answer,/₹1,70,000 per semester/);
  assert.match(ask(...steps,'what about ECE?').answer,/₹1,35,000/);
  assert.match(ask(...steps,'అయితే ఈసీఈ కి?').answer,/₹1,35,000/);
  assert.match(ask(...steps,'second year?').answer,/₹1,74,500/);
  assert.match(ask('ECE fees','CSE కాదు ECE').answer,/₹1,35,000/);
  const ai=ask('How much is AI ML?', 'CSE');
  assert.match(ai.answer,/₹1,70,000 per semester/);
  assert.doesNotMatch(ai.answer,/₹30,000|a year/);
  assert.match(ai.sources[0].href,/fee-scholarship/);
});
test('unknown, combined and personal figures cannot inherit the last fee',()=>{
  for (const u of ['What is the fee for architecture?', 'fee for fashion illustration', 'Fees for MBA and BBA','What about CSE for four years?', 'total fees including hostel','CSE and ECE fee','CSE fee after scholarship','my application fee']) {
    assert.doesNotMatch(ask('BCA fees',u).answer,/₹/,u);
  }
  assert.doesNotMatch(ask('CSE fee','SRU address చెప్పు','ఫీజు ఎంత').answer,/₹/);
  assert.match(ask('fees','BTech','CAC').answer,/Did you mean/);
  assert.match(ask('fees','BTech','CAC','yes').answer,/₹1,70,000/);
});
test('standard tuition differs by programme',()=>{
  for (const [user,value] of [['MBA','1,50,000'],['BBA','75,000'],['BBA Finance','1,00,000'],['EEE','1,00,000'],['CSE','1,70,000'],['BCA','75,000'],['B.Com','50,000'],['B.Sc Computer Science','75,000'],['AI and Robotics','2,00,000'],['M.Tech','50,000']]) {
    assert.ok(ask('fees for '+user).answer.includes('₹'+value),user);
  }
});
test('join, application and hostel answers are interactive and scoped',()=>{
  assert.match(ask('నాకు జాయిన్ కావాలని ఉంది').answer,/కోర్సు/);
  assert.match(ask('ఎలా జాయిన్ కావాలి?').answer,/అప్లై నౌ/);
  assert.match(ask('I want to join','BTech','CSE').answer,/full name/);
  assert.match(ask('I want to join','BTech','CSE','Ravi','Yes').answer,/Intermediate/);
  assert.match(ask('hostel fees').answer,/non-AC/);
  assert.match(ask('hostel fees','AC','two sharing').answer,/semester payment/);
  assert.match(ask('hostel fees','non ac','three').answer,/semester payment/);
  assert.doesNotMatch(ask('hostel fees','non ac','two').answer,/₹/);
  assert.match(ask('CSE fee','does that include hostel?').answer,/separate/);
});
test('the caller can switch topic and origin, including one-word travel follow-ups',()=>{
  assert.match(ask('SR గురించి చెప్పు').answer,/ఇంజినీరింగ్/);
  assert.match(ask('SRU అడ్రస్ చెప్పు').answer,/అనంతసాగర్/);
  assert.match(ask('నేను వరంగల్ లో ఉంటున్నాను. ఎలా రావాలి?').answer,/క్యాబ్/);
  const trip=['నేను ఢిల్లీలో ఉంటున్నాను','ఎలా రావాలి?'];
  assert.match(ask(...trip).answer,/ఢిల్లీ/);
  assert.match(ask(...trip,'flight').answer,/హైదరాబాద్/);
  assert.match(ask('I am from Delhi','how do I get there?','by train').answer,/Kazipet/);
  assert.match(ask('How do I reach the campus?').answer,/starting from/);
  assert.match(ask('I live in Warangal','I am from Delhi, how to reach SRU?').answer,/Delhi/);
});
test('speech uses clean amounts, brief social answers and no repeated introduction',()=>{
  assert.equal(forSpeech('₹1,70,000','te-IN'),'170000 రూపాయలు');
  assert.equal(forSpeech('₹1,35,000','en-IN'),'135000 rupees');
  assert.match(ask('hi buddy, ఎలా ఉన్నావు?').answer,/బాగున్నాను/);
  assert.doesNotMatch(ask('hello').answer,/University|SRU|fees/);
  assert.equal(dialogue('Tell me about the robotics club','en-IN',[]),null);
});
