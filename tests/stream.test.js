import {test} from 'node:test';
import assert from 'node:assert/strict';
import {streamSpeech} from '../lib/sarvam.js';
import {VoiceQueue} from '../public/playback.js';
import {Detector} from '../public/speech.js';

process.env.SARVAM_API_KEY='offline-test';

function mockAudio() {
  const nodes=[];
  const context={
    currentTime:1,
    createBuffer(channels,count,rate){
      const values=new Float32Array(count);
      return {duration:count/rate,getChannelData:()=>values};
    },
    createBufferSource(){
      const node={connect(){},disconnect(){},start(when){this.when=when;},stop(){this.stopped=true;}};
      nodes.push(node);
      return node;
    }
  };
  const events=[];
  const queue=new VoiceQueue(context,{},()=>events.push('start'),()=>events.push('end'));
  return {queue,nodes,events,context};
}
test('audio packets are scheduled continuously and playback ends only once',()=>{
  const {queue,nodes,events}=mockAudio();
  const data=new Uint8Array(4800);
  data[1]=64;
  queue.pcm(data,24000);
  assert.equal(nodes.length,0);
  queue.pcm(data,24000);
  assert.equal(nodes.length,2);
  assert.equal(nodes[0].buffer.getChannelData(0)[0],0.5);
  assert.equal(nodes[1].when,nodes[0].when+0.1);
  nodes[0].onended();
  nodes[1].onended();
  assert.deepEqual(events,['start']);
  queue.pcm(data,24000);
  queue.finish();
  nodes[2].onended();
  queue.finish();
  assert.deepEqual(events,['start','end']);
});
test('interrupting speech cancels all buffered audio including late packets',()=>{
  const {queue,nodes,events}=mockAudio();
  queue.pcm(new Uint8Array(9600),24000);
  queue.pcm(new Uint8Array(12000),24000);
  queue.stop();
  queue.pcm(new Uint8Array(9600),24000);
  queue.finish();
  assert.equal(nodes.length,2);
  assert.ok(nodes.every(n=>n.stopped && !n.onended));
  assert.deepEqual(events,['start']);
});
test('Sarvam PCM streaming preserves split samples, approved phrase caching and pacing',async t=>{
  const original=Buffer.alloc(15002,5);
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const body=JSON.parse(opts.body);
    calls.push(body);
    assert.ok(url.endsWith('/text-to-speech/stream'));
    assert.equal(body.output_audio_codec,'linear16');
    return new Response(new ReadableStream({start(c){
      c.enqueue(original.subarray(0,5001));
      c.enqueue(original.subarray(5001,10175));
      c.enqueue(original.subarray(10175));
      c.close();
    }}),{headers:{'content-type':'audio/pcm'}});
  });
  for(const lang of ['te-IN','te-IN','en-IN','en-IN']) {
    const chunks=[];
    await streamSpeech({text:'Hello',publicPhrase:lang==='te-IN'},lang,e=>chunks.push(e),AbortSignal.timeout(500));
    assert.equal(chunks.pop().type,'done');
    const raw=chunks.map(c=>Buffer.from(c.audio,'base64'));
    assert.ok(raw.every(c=>c.length%2===0));
    assert.deepEqual(Buffer.concat(raw),original);
  }
  assert.deepEqual(calls.map(a=>a.pace),[1.19,1.15,1.15]);
});
test('falls back to WAV only before the first packet, never repeats spoken words',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async url=>url.endsWith('/stream')
    ? new Response('',{status:400}) : Response.json({audios:['sample']}));
  const messages=[];
  const request=()=>streamSpeech({text:'Test'},'en-IN',x=>messages.push(x),AbortSignal.timeout(500));
  await request();
  assert.deepEqual(messages,[{type:'audio',audio:'sample'}]);
  fetchMock.mock.mockImplementation(async()=>new Response(new ReadableStream({
    start(controller){controller.enqueue(new Uint8Array(5800));},
    pull(controller){controller.error(Error('interrupted'));}
  }),{headers:{'Content-Type':'audio/pcm'}}));
  await assert.rejects(request);
  assert.equal(fetchMock.mock.callCount(),3);
  assert.equal(messages.at(-1).type,'pcm');
});
test('pauses are 420 ms on short questions and 500 ms on longer questions',()=>{
  for(const [voice,gap] of [[19,21],[80,25]]){
    const detector=new Detector();
    for(let i=0;i<voice;i++) detector.push(new Float32Array(320).fill(.06));
    for(let j=0;j<gap-1;j++) assert.equal(detector.push(new Float32Array(320)),undefined);
    assert.equal(detector.push(new Float32Array(320)).type,'turn');
  }
});
