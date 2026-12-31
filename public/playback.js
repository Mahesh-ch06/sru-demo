// All buffers share the same Web Audio clock. Network chunk boundaries should
// not add pauses, and speaking over the answer must stop every scheduled buffer.
export class VoiceQueue {
  constructor(context, destination, onStart, onEnd) {
    this.context = context;
    this.destination = destination;
    this.onStart = onStart;
    this.onEnd = onEnd;
    this.sources = new Set();
    this.buffered = [];
    this.seconds = 0;
    this.next = 0;
    this.started = false;
    this.closed = false;
    this.cancelled = false;
  }
  pcm(bytes, rate) {
    if (this.closed || this.cancelled) return;
    const samples = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const buffer = this.context.createBuffer(1,bytes.byteLength / 2,rate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = samples.getInt16(2*i,true) / 32768;
    this.push(buffer);
  }
  push(buffer) {
    if (this.closed || this.cancelled) return;
    this.buffered.push(buffer);
    this.seconds += buffer.duration;
    // Keep a short cushion for mobile network jitter. Start with the first
    // usable audio rather than waiting for the complete utterance.
    if (this.started || this.seconds >= .18) this.flush();
  }
  flush() {
    if (!this.buffered.length) return;
    if (!this.started) {
      this.started = true;
      this.next = this.context.currentTime + .055;
      this.onStart();
    }
    for (const buffer of this.buffered) {
      const node = this.context.createBufferSource();
      node.buffer = buffer;
      node.connect(this.destination);
      this.sources.add(node);
      node.onended = () => {
        node.disconnect();
        this.sources.delete(node);
        if (!this.cancelled && this.closed && !this.sources.size) this.onEnd();
      };
      const when = Math.max(this.next,this.context.currentTime + .004);
      node.start(when);
      this.next = when + buffer.duration;
    }
    this.buffered = [];
    this.seconds = 0;
  }
  finish() {
    if (this.closed || this.cancelled) return;
    this.closed = true;
    this.flush();
    if (!this.sources.size) this.onEnd();
  }
  stop() {
    this.cancelled = true;
    this.buffered = [];
    for (const node of this.sources) {
      node.onended = null;
      node.stop();
      node.disconnect();
    }
    this.sources.clear();
  }
}
