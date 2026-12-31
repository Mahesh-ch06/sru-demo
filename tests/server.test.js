import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, decodeTurn } from '../api/voice.js';
import { cleanReply, languageFor } from '../lib/sarvam.js';
import { encode, wavBytes } from '../public/speech.js';

const base = 'https://voice.example';
process.env.SARVAM_API_KEY = 'offline-test';
process.env.DEMO_ACCESS_CODE = 'test-gate';
const headers = { 'content-type':'application/json', 'x-demo-code':'test-gate', origin:base };
const post = (value,extra = {}) => handle(new Request(base+'/api/voice', {
  method:'POST',headers:{...headers,...extra},body:JSON.stringify(value)
}));

test('language switches at each turn and respects explicit requests', () => {
  assert.equal(languageFor('Hi buddy, ఎలా ఉన్నావు?', 'en-IN'),'te-IN');
  assert.equal(languageFor('Naku hostel fees cheppu', 'en-IN'),'te-IN');
  assert.equal(languageFor('Where is it?', 'te-IN','te-IN'),'en-IN');
  assert.equal(languageFor('hello', 'te-IN','te-IN'),'en-IN');
  assert.equal(languageFor('ఇది చెప్పండి in English', 'te-IN'),'en-IN');
  assert.equal(languageFor('please answer in Telugu', 'en-IN'),'te-IN');
  assert.equal(languageFor('ECE?', 'en-IN','te-IN'),'te-IN');
});
test('only approved sources appear and missing fee quotes are declined', () => {
  const r = cleanReply('In Warangal. [visit][visit][otherid]', 'en-IN');
  assert.equal(r.text,'In Warangal.');
  assert.deepEqual(r.sources.map(s=>s.href),['https://sru.edu.in/visit-us/']);
  assert.doesNotMatch(cleanReply('The fee is ₹9,99,999. [tuition]','en-IN').text,/999/);
});
test('refuses cross-site posts, invalid access, and invalid audio', async () => {
  assert.equal((await post({text:'hello'},{origin:'https://other.example'})).status,403);
  assert.equal((await post({text:'hello'},{'x-demo-code':''})).status,403);
  assert.equal((await post({audio:'not wav'})).status,400);
  assert.equal((await post({text:'a'.repeat(501)})).status,400);
  assert.throws(()=>decodeTurn({text:'x',history:[{role:'system'}]}));
  const data = await (await handle(new Request(base))).json();
  assert.deepEqual(data,{ready:true,locked:true});
});
test('converts one WAV turn into a grounded reply and audio without sharing the key with the client',async t=>{
  const called = [];
  t.mock.method(globalThis,'fetch',async (url, options) => {
    called.push(new URL(url).pathname);
    assert.equal(new URL(url).hostname,'api.sarvam.ai');
    assert.equal(options.headers['api-subscription-key'],'offline-test');
    if (url.endsWith('/speech-to-text')) {
      assert.equal(options.body.get('language_code'),'unknown');
      return Response.json({transcript:'Where is it?',language_code:'en-IN'});
    }
    const params = JSON.parse(options.body);
    if (url.endsWith('/chat/completions')) {
      assert.match(params.messages.at(-1).content,/Tell me about SRU/);
      assert.match(params.messages[0].content,/Hasanparthy/);
      return Response.json({choices:[{message:{content:'Near Warangal. [visit]'}}]});
    }
    assert.equal(params.text,'Near Warangal.');
    return Response.json({audios:['test-audio']});
  });
  const audio = encode(wavBytes(Array(30).fill(new Float32Array(320))));
  const text = await (await post({ audio,history:[{user:'Tell me about SRU.',answer:'SR University.',lang:'en-IN'}]})).text();
  assert.doesNotMatch(text,/offline-test|test-gate/);
  assert.deepEqual(called,['/speech-to-text','/v2/chat/completions','/text-to-speech']);
  assert.deepEqual(text.trim().split('\n').map(s=>JSON.parse(s).type),['heard','reply','audio']);
});
test('empty audio transcript skips the model and errors do not expose provider internals',async t=>{
  const proxy = t.mock.method(globalThis,'fetch',async () => Response.json({transcript:'  '}));
  const audio = encode(wavBytes(Array(20).fill(new Float32Array(320))));
  assert.equal(JSON.parse(await (await post({ audio })).text()).type,'skip');
  assert.equal(proxy.mock.callCount(),1);
  proxy.mock.mockImplementation(async()=>new Response('provider-private-data',{status:401}));
  const text=await (await post({text:'Hello'})).text();
  assert.doesNotMatch(text,/provider-private-data/);
  assert.match(text,/error/);
});

test('a short Telugu question mistaken for Kannada retries only that turn', async t => {
  const {transcribe} = await import('../lib/sarvam.js');
  const modes=[];
  t.mock.method(globalThis,'fetch',async (_, options)=>{
    const code=options.body.get('language_code');
    modes.push(code);
    return Response.json(code==='unknown' ?
      { language_code:'kn-IN', transcript:'ಹಾಸ್ಟೆಲ್ ಫೀಸ್ ಎಂತ?' } :
      { language_code:'te-IN', transcript:'హాస్టల్ ఫీజు ఎంత?' });
  });
  const t1=await transcribe(new Uint8Array(6400),new AbortController().signal);
  assert.equal(t1.detected,'te-IN');
  assert.deepEqual(modes,['unknown','te-IN']);
});
test('the voice model receives corrected English when a prior Telugu turn leaks through',async t=>{
  const steps=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const data=JSON.parse(options.body);
    steps.push(new URL(url).pathname);
    if (url.endsWith('/chat/completions')) return Response.json({choices:[{message:{content:'వరంగల్ దగ్గర. [visit]'}}]});
    if (url.endsWith('/translate')) {
      assert.equal(data.target_language_code,'en-IN');
      return Response.json({translated_text:'Near Warangal.'});
    }
    assert.equal(data.language_code,'en-IN');
    assert.equal(data.text,'Near Warangal.');
    return Response.json({audios:['sample']});
  });
  const result=await (await post({text:'Where is it?',history:[{user:'హాయ్',answer:'నమస్తే',lang:'te-IN'}]})).text();
  assert.deepEqual(steps,['/v2/chat/completions','/translate','/text-to-speech']);
  assert.match(result,/Near Warangal/);
});
