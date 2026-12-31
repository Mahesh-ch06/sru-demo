// Mono audio, 20 ms per frame. Keep the same timing on 44.1 and 48 kHz devices.
export class Frames {
  constructor(rate, send) {
    this.rate = rate;
    this.send = send;
    this.buf = new Float32Array(320);
    this.i = this.sum = this.n = this.phase = 0;
  }
  push(samples) {
    for (let j = 0; j < samples.length; j++) {
      this.sum += samples[j];
      this.n++;
      this.phase += 16000;
      if (this.phase >= this.rate) {
        this.phase -= this.rate;
        this.buf[this.i++] = this.sum / this.n;
        this.sum = this.n = 0;
        if (this.i === 320) {
          this.send(this.buf);
          this.buf = new Float32Array(320);
          this.i = 0;
        }
      }
    }
  }
}

export class Detector {
  constructor() {
    this.floor = 0.0015;
    this.clear();
  }
  clear() {
    this.frames = [];
    this.active = false;
    this.hits = this.gap = this.voiced = this.level = 0;
  }
  push(frame, playback = false, shortAnswer = false, pending = false) {
    let sum = 0;
    for (const x of frame) sum += x * x;
    const rms = this.level = Math.sqrt(sum / frame.length);
    this.frames.push(frame);
    if (!this.active) {
      // Keep a quarter second before speech so soft opening syllables survive.
      if (this.frames.length > 14) this.frames.shift();
      const threshold = playback ? Math.max(0.023, this.floor * 4) : Math.max(0.005, this.floor * 2.8);
      if (rms >= threshold) this.hits++;
      else {
        this.hits = Math.max(0, this.hits - 2);
        if (!playback) this.floor = Math.max(0.0008, Math.min(0.035, 0.955 * this.floor + 0.045 * rms));
      }
      // A quick "yes" often has only 80–120 ms of voiced sound. Keep the
      // higher playback energy threshold, but allow a short, sustained reply.
      // A start cancels an in-flight response. While waiting, require at
      // least as much speech as a valid turn, so a tap cannot swallow it.
      const startFrames = playback ? (shortAnswer ? 5 : 8) : pending ? (shortAnswer ? 4 : 6) : 3;
      if (this.hits < startFrames) return;
      this.voiced = this.hits;
      this.active = true;
      return { type: 'start' };
    }
    if (rms > Math.max(0.0035, this.floor * 1.75)) {
      this.voiced++;
      this.gap = 0;
    } else this.gap++;
    // Short turns like a course name should finish quickly. Give a longer
    // question extra room for a breath before recognising the end of the turn.
    const endGap = this.voiced < 65 ? 21 : 25;
    if (this.gap < endGap && this.frames.length < 1150) return;
    const frames = this.frames.slice(0, this.frames.length - Math.max(0, this.gap - 8));
    const valid = this.voiced >= (shortAnswer ? 4 : 6) && frames.length >= 10;
    this.clear();
    return valid ? { type: 'turn', frames } : { type: 'noise' };
  }
}

export function wavBytes(frames) {
  const size = frames.length * 640;
  const bytes = new Uint8Array(44 + size);
  const view = new DataView(bytes.buffer);
  const tag = (offset, s) => { for (let i = 0; i < s.length; i++) bytes[offset + i] = s.charCodeAt(i); };
  tag(0, 'RIFF'); view.setUint32(4, size + 36, true); tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, 'data'); view.setUint32(40, size, true);
  let pos = 44;
  for (const frame of frames) for (const sample of frame) {
    view.setInt16(pos, Math.max(-1, Math.min(1, sample)) * 32767, true);
    pos += 2;
  }
  return bytes;
}

export function encode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
