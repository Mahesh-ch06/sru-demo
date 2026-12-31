import { prepareTurn } from '../lib/dialogue.js';
import { remember } from '../lib/call.js';
import { transcribe, respond, speak, streamSpeech, languageFor, ServiceError } from '../lib/sarvam.js';
import { access } from '../lib/access.js';
import { withoutBirthDate } from '../lib/admissions.js';

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data, status = 200) => Response.json(data, { status, headers });
const limit = 1150000;
let windowStart = 0;
const requests = new Map();

function allowed(request) {
  // Best-effort, per warm instance. Protect a shared deployment at the edge too.
  if (Date.now() - windowStart >= 60000) {
    requests.clear();
    windowStart = Date.now();
  }
  const id = request.headers.get('x-vercel-forwarded-for')?.split(',')[0] || 'local';
  const count = requests.get(id) || 0;
  if (count >= 20 || requests.size > 1000) return false;
  requests.set(id, count + 1);
  return true;
}

export function decodeTurn(value) {
  if (!value || typeof value !== 'object') throw Error();
  const { text, audio, history = [], memory } = value;
  if (memory!=null && (typeof memory!=='object' || Array.isArray(memory) || JSON.stringify(memory).length>1600)) throw Error();
  const streamAudio = value.streamAudio === true;
  if (!Array.isArray(history) || history.length > 40 || history.some(p =>
    !p || typeof p.user !== 'string' || typeof p.answer !== 'string' ||
    p.user.length > 800 || p.answer.length > 800 || !['te-IN','en-IN'].includes(p.lang))) throw Error();
  if (text !== undefined && !audio && typeof text === 'string' && text.trim() && text.length <= 500)
    return { text: text.trim(), history, streamAudio, memory };
  if (text !== undefined || typeof audio !== 'string' || audio.length > 1100000) throw Error();
  const wav = Buffer.from(audio, 'base64');
  if (wav.length < 6400 || wav.length > 800044 || wav.length % 2 !== 0 ||
    wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 16) !== 'WAVEfmt ' ||
    wav.readUInt32LE(4) !== wav.length - 8 || wav.readUInt32LE(16) !== 16 ||
    wav.readUInt16LE(20) !== 1 || wav.readUInt16LE(22) !== 1 || wav.readUInt32LE(24) !== 16000 ||
    wav.readUInt16LE(34) !== 16 || wav.toString('ascii', 36, 40) !== 'data' ||
    wav.readUInt32LE(40) !== wav.length - 44) throw Error();
  return { wav, history, streamAudio, memory };
}

async function read(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request.body) {
    if ((size += chunk.length) > limit) throw Error();
    chunks.push(chunk);
  }
  return decodeTurn(JSON.parse(Buffer.concat(chunks).toString('utf8')));
}

export async function conversation(turn, send, signal) {
  const { history } = turn;
  const { text, detected } = turn.wav ? await transcribe(turn.wav, signal,history.at(-1)?.lang) : turn;
  if (!text || !/[\p{L}\p{N}]/u.test(text)) return send({ type: 'skip',
    message:history.at(-1)?.lang==='te-IN' ? 'సరిగ్గా వినిపించలేదు. కొంచెం దగ్గరగా మాట్లాడండి.' : undefined });
  const lang = languageFor(text, detected, history.at(-1)?.lang);
  const utterance = withoutBirthDate(text.slice(0,800));
  send({ type: 'heard', text:utterance, lang });
  const context=prepareTurn(utterance,history,turn.memory);
  const reply = await respond(utterance, lang, history, signal, context);
  const shortAnswer=context.next.topic==='guidance' && ['name','offer','marks'].includes(context.next.journey?.step);
  send({ type: 'reply', shortAnswer, text:reply.text, sources:reply.sources, options:reply.options, privateTurn:reply.privateTurn || reply.publicPhrase === false, memory:remember(context.next), lang });
  if (turn.streamAudio) return streamSpeech(reply,lang,send,signal);
  const audio = await speak(reply.text, lang, signal);
  send({ type: 'audio', audio });
}

export async function handle(request) {
  const ready = Boolean(process.env.SARVAM_API_KEY?.trim());
  const gate = access(request);
  if (request.method === 'GET') {
    const result = json({ ready, locked: !gate.allowed });
    if (gate.cookie) result.headers.set('Set-Cookie', gate.cookie);
    return result;
  }
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const origin = request.headers.get('origin');
  if ((origin && origin !== new URL(request.url).origin) ||
    request.headers.get('sec-fetch-site') === 'cross-site' || !gate.allowed)
    return json({ error: 'Reopen your call link or enter your demo code.' }, 403);
  if (!ready) return json({ error: 'Add SARVAM_API_KEY on the server to enable calls.' }, 503);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'Expected JSON.' }, 415);
  if (Number(request.headers.get('content-length')) > limit) return json({ error: 'Turn too long.' }, 413);
  if (!allowed(request)) return json({ error: 'Too many turns. Take a short pause, then try again.' }, 429);
  let turn;
  try { turn = await read(request); }
  catch { return json({ error: 'Could not read this turn. Please try again.' }, 400); }

  const cancel = new AbortController();
  const signal = AbortSignal.any([cancel.signal, request.signal, AbortSignal.timeout(52000)]);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = data => {
        if (!cancel.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(data) + '\n'));
      };
      try {
        await conversation(turn, send, signal);
      } catch (error) {
        if (!request.signal.aborted) send({ type: 'error', message: error instanceof ServiceError
          ? error.message : 'I lost the connection to Sarvam. Please speak again.' });
      } finally {
        if (!cancel.signal.aborted) controller.close();
      }
    },
    cancel() { cancel.abort(); }
  });
  return new Response(stream, { headers: { ...headers, 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}

export default { fetch: handle };
