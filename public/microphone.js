import { Frames } from './speech.js';

class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frames = new Frames(sampleRate, frame => this.port.postMessage(frame, [frame.buffer]));
  }
  process(inputs) {
    if (inputs[0]?.[0]) this.frames.push(inputs[0][0]);
    // Leave the output silent. The microphone is never routed back to the speakers.
    return true;
  }
}
registerProcessor('sru-capture', Capture);
