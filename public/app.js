import { Detector, Frames, wavBytes, encode } from './speech.js';
import { drawOrb } from './orb.js';
import { VoiceQueue } from './playback.js';

const el = id => document.getElementById(id);
const call = el('call'), mute = el('mute'), stage = el('stage'), transcript = el('messages');
const question = el('question'), submit = el('composer').querySelector('button');
const detector = new Detector();
const accessForm = el('accessForm'), accessCode = el('accessCode');
const pathCode = location.pathname.match(/^\/join\/([\w.-]+)\/?$/)?.[1];
const fragmentCode = new URLSearchParams(location.hash.slice(1)).get('call');
let code = pathCode || fragmentCode || '';
try {
  code ||= sessionStorage.getItem('sru-demo-access') || '';
} catch { /* The invitation also works without tab storage. */ }
let auth = {};
const session = { memory:null, history: [], shortAnswer: false, connected: false, starting: false, muted: false, id: 0 };
let ctx, audioOut, turn, stream, capture, mic, started, timer, quietUntil = 0, audioMeter;
let prefixFrames = null;
let lastVoice;
function clearReplay(){
  lastVoice?.button.remove();
  lastVoice=null;
}
function replayButton(clip,playing){
  const label=playing?'Stop audio':'Replay answer';
  clip.button.title=label;
  clip.button.setAttribute('aria-label', label);
  clip.button.querySelector('use').setAttribute('href',playing?'#stop':'#replay');
}
// Keep only the latest completed reply in this tab. No mic audio, upload,
// durable storage or new synthesis request is involved in a replay.
function enableReplay(task){
  if(!task.row || !task.clips?.length || task.signal.aborted) return;
  const button=document.createElement('button');
  button.className='play-again';
  button.innerHTML='<svg aria-hidden="true"><use href="#replay"/></svg>';
  task.row.querySelector('b').append(button);
  const clip=lastVoice={button,chunks:task.clips};
  replayButton(clip,!!audioOut);
  button.onclick=async()=>{
    if(clip!==lastVoice) return;
    if(audioOut){interrupt();settle();return;}
    try{
      await activateAudio();
      if(clip!==lastVoice || turn || audioOut) return;
      const queue=startOutput();
      replayButton(clip,true);
      for(const chunk of clip.chunks){
        if(chunk.buffer)queue.push(chunk.buffer);
        else queue.pcm(chunk.bytes,chunk.rate);
      }
      queue.finish();
    }catch{interrupt();settle();notice('Couldn’t replay audio. You can read the answer below.');}
  };
}
let wakeLock;
// Keep a foreground call awake on devices that allow it. This is optional
// and must never block a call or outlive a hang-up.
async function keepAwake() {
  if (!navigator.wakeLock || !session.connected || document.hidden || wakeLock && !wakeLock.released) return;
  const id=session.id;
  try {
    const lock=await navigator.wakeLock.request('screen');
    if (session.id!==id || !session.connected || document.hidden || wakeLock && !wakeLock.released)
      await lock.release();
    else wakeLock=lock;
  } catch { /* Power saving and browser policy can disallow screen locks. */ }
}
const sample = new Uint8Array(256);
const views = {
  checking: ['Connecting', 'Talk to SRU Buddy', 'Checking your connection…'],
  invite: ['Demo access', 'Welcome to SRU Buddy', 'Open your call link or enter the demo code below.'],
  offline: ['Disconnected', 'Couldn’t connect', 'Check your network and try again.'],
  missing: ['Setup required', 'Voice service unavailable', 'The server needs a Sarvam key.'],
  idle: ['Ready', 'Talk to SRU Buddy', 'Start once. Speak in English or Telugu.'],
  starting: ['Connecting', 'Getting ready…', 'Allow microphone access to start your call.'],
  listening: ['Connected', 'I’m listening', 'Go ahead. I’ll reply when you pause.'],
  hearing: ['Connected', 'I can hear you', 'Take your time.'],
  busy: ['Connected', 'One moment…', 'Checking your question.'],
  reply: ['Speaking', 'Speaking…', 'You can interrupt at any time.'],
  muted: ['Muted', 'Microphone muted', 'Unmute to continue your call.'],
  ended: ['Call ended', 'Call ended', 'Your microphone is off.'],
  error: ['Unavailable', 'Couldn’t start the call', 'You can also type a question.']
};
function view(mode) {
  const [status,title,hint] = views[mode];
  stage.dataset.mode = mode;
  el('status').textContent = status;
  el('title').textContent = title;
  el('hint').textContent = mode === 'reply' && (!session.connected || session.muted) ?
    'You can read along in the transcript.' : hint;
  el('liveTag').hidden=!session.connected;
  const active = session.connected || session.starting;
  stage.classList.toggle('in-call',active);
  call.classList.toggle('end',active);
  call.querySelector('span').textContent = session.starting ? 'Cancel' : (session.connected ? 'End call' : 'Start call');
  mute.hidden = !session.connected;
  mute.setAttribute('aria-pressed',String(session.muted));
  mute.setAttribute('aria-label', (session.muted ? 'Unmute' : 'Mute') + ' microphone');
  mute.title = session.muted ? 'Unmute' : 'Mute';
  mute.querySelector('use').setAttribute('href',session.muted ? '#mic-off' : '#mic');
}
function settle() {
  view(session.starting ? 'starting' : !session.connected ? 'idle' : session.muted ? 'muted' : 'listening');
}
function notice(message = '') {
  el('notice').textContent = message;
  el('notice').hidden = !message;
}
function accessView(mode) {
  const enabled = mode === 'idle';
  accessForm.hidden = mode !== 'invite';
  el('callControls').hidden = mode === 'invite';
  for (const item of document.querySelectorAll('.examples button, #question')) item.disabled = !enabled;
  submit.disabled = !enabled || !question.value.trim();
  call.disabled = !enabled && mode !== 'offline';
  view(mode);
  if (mode === 'checking' || mode === 'missing') call.querySelector('span').textContent = mode === 'checking' ? 'Connecting…' : 'Unavailable';
  if (mode === 'offline') call.querySelector('span').textContent = 'Retry';
}

async function connect(candidate) {
  notice();
  accessView('checking');
  const headers = candidate ? { 'X-Demo-Code': candidate } : {};
  try {
    const response = await fetch('/api/voice', {
      headers, cache:'no-store', credentials:'same-origin', signal:AbortSignal.timeout(15000)
    });
    if (!response.ok) throw Error();
    const state = await response.json();
    if (!state.ready) return accessView('missing');
    if (state.locked) {
      accessView('invite');
      if (candidate) notice('This demo code is invalid or expired. Try your latest link.');
      return;
    }
    // Keep the current tab working even if an in-app browser blocks cookies.
    auth = headers;
    code = candidate;
    accessCode.value = '';
    try {
      if (candidate) sessionStorage.setItem('sru-demo-access', candidate);
    } catch { /* Cookie and in-memory header still work. */ }
    accessView('idle');
  } catch { accessView('offline'); }
}

accessForm.onsubmit = event => {
  event.preventDefault();
  const input = accessCode.value.trim();
  const candidate = input.match(/\/join\/([\w.-]+)\/?$/)?.[1] || input;
  if (!/^[\w.-]{1,128}$/.test(candidate) || /^sk[_-]/i.test(candidate)) {
    accessCode.value = '';
    notice('Use the demo code here. Keep API keys on the server.');
    return;
  }
  connect(candidate);
};
function updateTimer() {
  const seconds = Math.floor((performance.now() - started) / 1000);
  el('timer').textContent = [Math.floor(seconds/60), seconds%60].map(v => String(v).padStart(2,'0')).join(':');
}
function line(who, text, lang = '', links = [], options = []) {
  el('empty').hidden = true;
  el('panelTitle').textContent='Conversation';
  el('erase').hidden = transcript.hidden = false;
  const row = document.createElement('div');
  row.className = 'line ' + who;
  if (who !== 'progress') {
    const name = document.createElement('b');
    if (who === 'user') name.textContent = lang === 'te-IN' ? 'మీరు' : 'You';
    else {
      const logo = new Image();
      logo.alt = ''; logo.src = '/mark.svg';
      name.append(logo,'SRU Buddy');
    }
    row.append(name);
  }
  const content = document.createElement('p');
  content.textContent = text;
  content.lang = lang;
  row.append(content);
  for (const source of links) {
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = source.href;
    link.textContent = source.title + ' ↗';
    row.append(link);
  }
  if (options.length) {
    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.lang = lang;
    for (const label of options) {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => type(label);
      choices.append(button);
    }
    row.append(choices);
  }
  transcript.append(row);
  while (transcript.children.length > 80) transcript.firstChild.remove();
  transcript.scrollTop = transcript.scrollHeight;
  return row;
}

function activateAudio() {
  if (!ctx || ctx.state === 'closed') {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw Error('Audio unavailable');
    ctx = new Context({ latencyHint: 'interactive' });
    audioMeter = ctx.createAnalyser();
    audioMeter.fftSize = 256;
    audioMeter.connect(ctx.destination);
  }
  return ctx.resume();
}

function interrupt() {
  if (turn) {
    turn.abort();
    turn.progress?.remove();
    turn = null;
  }
  if (audioOut) {
    audioOut.stop();
    if(lastVoice) replayButton(lastVoice,false);
    audioOut = null;
  }
}
function endCall() {
  session.id++;
  clearReplay();
  wakeLock?.release().catch(()=>{});
  wakeLock=undefined;
  session.connected = session.starting = session.muted = false;
  interrupt();
  clearInterval(timer);
  prefixFrames = null;
  detector.clear();
  if (capture?.port) capture.port.onmessage = null;
  if (capture && !capture.port) capture.onaudioprocess = null;
  capture?.disconnect(); mic?.disconnect();
  stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
  capture = mic = stream = null;
  if (ctx) { ctx.close().catch(() => {}); ctx = audioMeter = null; }
  transcript.querySelector('.choices')?.remove();
  session.history = []; session.memory = null; session.shortAnswer = false;
  notice();
  view('ended');
}

function startOutput() {
  const queue = new VoiceQueue(ctx,audioMeter,() => {
    detector.clear();
    quietUntil = performance.now() + (session.shortAnswer ? 60 : 180);
    view('reply');
  },() => {
    if (audioOut !== queue) return;
    audioOut = null;
    if(lastVoice) replayButton(lastVoice,false);
    // Don't throw away the first syllable if the student answered just
    // as the last packet finished. Continue through the playback boundary.
    if (!session.shortAnswer && !detector.active && !detector.hits) {
      quietUntil = performance.now() + 100;
      detector.clear();
    }
    settle();
  });
  audioOut = queue;
  return queue;
}

async function send(payload,frames) {
  interrupt();
  clearReplay();
  prefixFrames = null;
  detector.clear();
  const task = turn = new AbortController();
  task.frames = frames;
  task.clips=[];
  task.sentAt = performance.now();
  const timeout = setTimeout(() => task.abort(), 55000);
  view('busy'); notice();
  transcript.querySelector('.choices')?.remove();
  task.progress = line('progress',payload.audio ? 'Transcribing…' : 'Sending…');
  let heard, replied = false, complete = false, pending = '';
  try {
    const response = await fetch('/api/voice', {
      method:'POST', signal:task.signal, headers:{ ...auth, 'Content-Type':'application/json' },
      body:JSON.stringify({ ...payload, history:session.history, memory:session.memory, streamAudio:true })
    });
    if (response.status === 403 && turn === task) {
      endCall();
      accessView('invite');
      notice('Access expired. Reopen your latest call link.');
      return;
    }
    if (!response.ok) {
      const info = await response.json().catch(() => null);
      if (turn === task) notice(info?.error || 'The server is unavailable. Please try again.');
      return;
    }
    const reader = response.body.getReader();
    const decode = new TextDecoder();
    while (turn === task) {
      const { value, done } = await reader.read();
      if (done || turn !== task) break;
      pending += decode.decode(value,{stream:true});
      const parts = pending.split('\n');
      pending = parts.pop();
      for (const part of parts) {
        if (turn !== task) return;
        if (!part) continue;
        const data = JSON.parse(part);
        task.progress?.remove();
        if (data.type === 'heard') {
          heard = data.text;
          task.heardRow = line('user',heard,data.lang);
          task.progress = line('progress',data.lang === 'te-IN' ? 'ఒక్క క్షణం…' : 'SRU Buddy is thinking…',data.lang);
        } else if (data.type === 'reply') {
          replied = true;
          session.shortAnswer = Boolean(data.options?.length || data.shortAnswer);
          task.frames = null;
          task.row=line('bot',data.text,data.lang,data.sources,data.options);
          // Keep only the last six non-sensitive turns and validated call slots.
          session.memory = data.memory;
          session.history.push({user:data.privateTurn ? '' : heard, answer:data.privateTurn ? '' : data.text,lang:data.lang});
          if (session.history.length > 6) session.history.shift();
          task.progress = line('progress',data.lang === 'te-IN' ? 'వాయిస్ సిద్ధమవుతోంది…' : 'Preparing voice…',data.lang);
        } else if (data.type === 'pcm' || data.type === 'audio') {
          const wav = data.type === 'audio';
          if (wav) complete = true;
          if (!ctx) {
            notice('Audio is unavailable. Read the reply in the transcript.');
            continue;
          }
          if (ctx.state !== 'running') await Promise.race([ctx.resume(),new Promise((_,reject)=>
            setTimeout(()=>reject(Error('Audio paused')),2500))]);
          if (turn !== task) return;
          const bytes = Uint8Array.from(atob(data.audio), c => c.charCodeAt(0));
          const queue = audioOut || startOutput();
          if (wav) {
            const buffer = await ctx.decodeAudioData(bytes.buffer);
            if (turn !== task) return;
            task.clips.push({buffer});
            queue.push(buffer);
            queue.finish();
            enableReplay(task);
          } else {
            task.clips.push({bytes,rate:data.rate});
            queue.pcm(bytes,data.rate);
          }
        } else if (data.type === 'done') {
          complete = true;
          audioOut?.finish();
          enableReplay(task);
        } else if (data.type === 'skip' || data.type === 'error') {
          complete = true;
          notice(data.message || 'I couldn’t hear the words. Try speaking a little closer.');
        }
      }
    }
    if (!complete && turn === task) throw Error('Incomplete turn');
  } catch {
    if (turn === task) notice(replied ? 'Playback failed. Read the reply in the transcript.' :
      'I couldn’t reach the voice service. Please try again.');
  } finally {
    clearTimeout(timeout);
    task.progress?.remove();
    if (turn === task) {
      audioOut?.finish();
      turn = null;
      if (!audioOut && !detector.active) settle();
    }
  }
}

function receive(frame) {
  if (!session.connected || session.muted || performance.now() < quietUntil) return;
  const action = detector.push(frame, Boolean(audioOut?.started), session.shortAnswer, Boolean(turn));
  if (action?.type === 'start') {
    // If a caller continued after a breath, keep the unfinished phrase and
    // retry as one utterance. Once a reply exists, this is an interruption.
    if (turn?.frames && performance.now()-turn.sentAt < 1100) {
      prefixFrames = turn.frames;
      turn.heardRow?.remove();
    }
    interrupt();
    notice();
    view('hearing');
  } else if (action?.type === 'turn') {
    const joined = prefixFrames && prefixFrames.length + action.frames.length <= 1150
      ? prefixFrames.concat(action.frames) : action.frames;
    send({audio:encode(wavBytes(joined))},joined);
  } else if (action?.type === 'noise') {
    if (prefixFrames) send({audio:encode(wavBytes(prefixFrames))},prefixFrames);
    else settle();
  }
}

async function startCall() {
  if (!navigator.mediaDevices?.getUserMedia || !isSecureContext) {
    view('error');
    notice('Open the HTTPS link directly in Chrome or Safari to use the microphone.');
    return;
  }
  const id = ++session.id;
  interrupt();
  session.starting = true;
  view('starting'); notice();
  let input;
  try {
    // Activate playback and request permission inside the same user gesture.
    const unlocked = activateAudio();
    const permission = navigator.mediaDevices.getUserMedia({ audio: {
      echoCancellation:true, noiseSuppression:true, autoGainControl:true, channelCount:1
    } }).then(s => {
      if (id === session.id) input = stream = s;
      else s.getTracks().forEach(t => t.stop());
    });
    await Promise.all([unlocked,permission]);
    if (id !== session.id) return;
    mic = ctx.createMediaStreamSource(input);
    if (ctx.audioWorklet) {
      try {
        await ctx.audioWorklet.addModule('/microphone.js');
        if (id !== session.id) return;
        capture = new AudioWorkletNode(ctx, 'sru-capture');
        capture.port.onmessage = e => receive(e.data);
      } catch { if (id !== session.id) return; }
    }
    if (!capture) {
      const frames = new Frames(ctx.sampleRate, receive);
      capture = ctx.createScriptProcessor(2048,1,1);
      capture.onaudioprocess = e => frames.push(e.inputBuffer.getChannelData(0));
    }
    mic.connect(capture);
    capture.connect(ctx.destination);
    input.getAudioTracks()[0].onended = () => {
      if (id === session.id) { endCall(); notice('Microphone disconnected. Start again when it’s ready.'); }
    };
    detector.clear(); quietUntil = 0;
    session.connected = true; session.starting = false;
    keepAwake();
    started = performance.now(); updateTimer();
    timer = setInterval(updateTimer,1000);
    settle();
  } catch (error) {
    if (id !== session.id) return;
    endCall(); view('error');
    const reason = {
      NotAllowedError:'Allow microphone access for this site in Chrome or Safari, then start again.',
      NotFoundError:'Connect a microphone and try again.',
      NotReadableError:'Close other apps using the microphone and try again.',
    };
    notice(reason[error.name] || reason[error.message] || 'Check your connection and microphone. Try Chrome or Safari.');
  }
}
function type(text) {
  if (!text.trim() || session.starting) return;
  try { activateAudio().catch(() => {}); } catch { /* Text still works. */ }
  question.value = ''; submit.disabled = true;
  send({text:text.trim()});
}
el('composer').onsubmit = event => { event.preventDefault(); type(question.value); };
question.oninput = () => { submit.disabled = !question.value.trim(); };
const suggestions=[
  [['school','Why choose SRU for CSE?'],['file','నాకు స్కాలర్‌షిప్ వస్తుందా?'],['home','Does the hostel fee include meals?'],['briefcase','Which companies recruit for CSE?']],
  [['briefcase','Who recruits ECE students?'],['home','హాస్టల్ ఫుడ్ ఎలా ఉంటుంది?'],['file','How can I apply for admission?'],['school','I want to join regular CSE']],
  [['school','Show me a campus tour video'],['file','లైబ్రరీ ఎప్పుడు తెరుస్తారు?'],['home','How late can seniors return to the hostel?'],['briefcase','How do I prepare for placements?']]
];
let offset=0;
const questions=suggestions.flat();
function showSuggestions(){
  const topics=el('topics');
  topics.replaceChildren();
  for(let i=0;i<4;i++){
    const [icon,text]=questions[(offset+i)%questions.length];
    const btn=document.createElement('button');
    btn.type='button';
    btn.innerHTML='<i><svg><use href="#'+icon+'"/></svg></i><span></span><svg><use href="#arrow"/></svg>';
    const label=btn.querySelector('span');
    if(/[అ-౿]/.test(text)) label.lang='te';
    label.textContent=text;
    btn.onclick=()=>type(text);
    topics.append(btn);
  }
}
el('fresh').onclick=()=>{
  const count=matchMedia('(max-width:720px)').matches?3:4;
  offset=(offset+count)%questions.length;
  showSuggestions();
};
showSuggestions();
call.onclick = () => {
  if (stage.dataset.mode === 'offline') return connect(code);
  if (session.connected || session.starting) endCall();
  else startCall();
};
mute.onclick = () => {
  session.muted = !session.muted;
  prefixFrames = null;
  stream.getAudioTracks().forEach(t => { t.enabled = !session.muted; });
  detector.clear(); notice();
  if (!turn && !audioOut) settle();
  else view(stage.dataset.mode);
};
el('erase').onclick = () => {
  interrupt(); session.history = []; session.memory = null; session.shortAnswer = false; prefixFrames = null;
  clearReplay();el('panelTitle').textContent='Start a conversation';
  transcript.replaceChildren(); el('erase').hidden = transcript.hidden = true;
  el('empty').hidden = false; detector.clear(); notice(); settle();
};
el('helpButton').onclick = () => el('guide').showModal();
el('dismiss').onclick = () => el('guide').close();
window.addEventListener('pagehide',endCall);
window.addEventListener('hashchange',() => {
  if (new URLSearchParams(location.hash.slice(1)).has('call')) location.reload();
});
document.addEventListener('visibilitychange',() => {
  if (!document.hidden) keepAwake();
  if (!document.hidden && session.connected && ctx?.state !== 'running')
    ctx?.resume().catch(() => notice('Audio paused. Reopen the call to continue.'));
});
connect(/^[\w.-]{1,128}$/.test(code) && !/^sk[_-]/i.test(code) ? code : '');
drawOrb(el('orb'), () => {
  let level = detector.level;
  if (audioOut && audioMeter) {
    audioMeter.getByteTimeDomainData(sample);
    let energy = 0;
    for (const x of sample) energy += ((x-128)/128)**2;
    level = Math.sqrt(energy/sample.length);
  }
  return {mode:stage.dataset.mode,level};
});
