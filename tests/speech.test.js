import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Frames, Detector, wavBytes, encode } from '../public/speech.js';
import { decodeTurn } from '../api/voice.js';

function feed(segments, d = new Detector()) {
  const events = [];
  for (const [count, level, playing] of segments) {
    for (let i=0; i<count; i++) {
      const event = d.push(new Float32Array(320).fill(level), playing);
      if (event) events.push(event);
    }
  }
  return events;
}

test('44.1 and 48 kHz input generate exactly fifty 20 ms frames per second', () => {
  for (const rate of [16000,44100,48000]) {
    let frames = 0;
    const converter = new Frames(rate, frame => { frames++; assert.equal(frame.length,320); });
    for (let i=0;i<rate;i+=128) converter.push(new Float32Array(Math.min(128,rate-i)));
    assert.equal(frames,50);
  }
});
test('keeps the first syllable and a pause, then re-arms for short hello', () => {
  const events = feed([[40,.001],[9,.012],[19,.001],[16,.03],[50,.001],[9,.017],[42,.001]]);
  assert.deepEqual(events.map(e=>e.type),['start','turn','start','turn']);
  for (const event of events.filter(e=>e.type==='turn')) {
    const wav = wavBytes(event.frames);
    assert.equal(decodeTurn({audio: encode(wav)}).wav.length,wav.length);
    assert.ok(event.frames[0][0] < .002);
  }
});
test('silence, clicks and quiet speaker leakage are ignored', () => {
  assert.deepEqual(feed([[180,.0005],[1,.04],[80,.001],[15,.012,true],[30,.002,true]]),[]);
});
test('talking over playback triggers an interruption and delivers a complete turn', () => {
  const events = feed([[15,.004,true],[10,.08,true],[11,.036],[40,.001]]);
  assert.deepEqual(events.map(e=>e.type),['start','turn']);
});
test('mute or hangup drops in-progress speech and long turns are bounded', () => {
  const d = new Detector();
  feed([[12,.02]],d);
  d.clear();
  assert.deepEqual(feed([[40,0]],d),[]);
  const events = feed([[1155,.025]],d);
  assert.equal(events[1].type,'turn');
  assert.ok(decodeTurn({audio:encode(wavBytes(events[1].frames))}).wav.length < 800044);
});
