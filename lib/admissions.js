import { normalize, money, plainBranch, selection, tuition } from './tuition.js';
import { boardFor, streamFor, readMarks, estimate, policyFor, standardTuition } from './merit.js';
import { references } from './university.js';

// Interpret a short answer in the context of the question we asked. Speech
// recognition may spell "yes" phonetically or include fillers and a branch.
const affirmative = /^(?:(?:uh+|um+|hmm+|oh|well|actually|please|buddy|ok(?:ay)?|i (?:already )?said|నాకు|నేను|naaku|naku) )*(?:ye+s+|yessir|yep|yup|yeah|yaa?|sure|okay|ok|of course|absolutely|definitely|please(?: do)?|check|go (?:ahead|on)|tell me|i do(?! not)|i (?:would )?(?:like|love|want) to|i['’]d (?:like|love) to|i am interested|avun[ua]+|avunandi|ounu+|sare|haa+n?|cheppu|cheppandi|telusukoval[a-z]*|అవున[ుూ్]|అవునవును|అవునండ[ిీ]|ఔను|ఔనండ[ిీ]|హా+|యా|ఆ|సరే|ఓకే|యె?స్|ఎస్|చెప్పండి|చెప్పు|తెలుసుకోవాల[^\s]*|కావాలి)(?: |$)/;
const decline = /^(?:no|nope|skip|pass|not now|maybe later|no thanks|no thank you|i (?:don.t|do not) want (?:it|a scholarship)|vaddu|vaddhu|ledu|వద్దు|వద్దండి|లేదు|ఇప్పుడు వద్దు|అక్కర్లేదు|అవసరం లేదు|తర్వాత)(?: |$)/;
const askingAward = /how much (?:can|could|would|will|do) i (?:get|receive|save)|(?:నాకు )?ఎంత (?:వస్తు|రావచ్చు|వచ్చే)|entha (?:vast|vach)|^(?:how much|ఎంత|చూడండి|please check it)$/;
const nameRecall = /^(?:what(?:'s|’s| is) my name|(?:can you |do you )?(?:remember|recall|know|tell me) my name|what (?:do|did) you call me|నా పేరు (?:ఏంటి|ఎంటి|ఏమిటి|గుర్తుందా)|నా పేరేంటి|naa? (?:peru|peeru) enti)$/;
const birthDate = /\b(?:d\s*\.?\s*o\s*\.?\s*b|birth ?date|date of birth|born on|birthday)\b|పుట్టిన\s*(?:తేదీ|రోజు)|జన్మదినం|[0-9౦-౯]{1,4}\s*([-/.])\s*[0-9౦-౯]{1,2}\s*\1\s*[0-9౦-౯]{2,4}/i;

// DOB is not part of the calculator. Drop that clause before history, score
// extraction and chat, retaining unrelated information (e.g. a preferred name).
export function withoutBirthDate(text) {
  if (!birthDate.test(text)) return text;
  return text.split(/\s*(?:[,;!](?!\s*\d)|[.]\s+|\band\b|మరియు)\s*/i)
    .filter(part=>part && !birthDate.test(part)).join(', ') || (/[\u0C00-\u0C7F]/.test(text) ? 'పుట్టిన తేదీ' : 'DOB');
}

const skipName = /skip|anonymous|prefer not|(?:don.t|do not) (?:want to )?(?:share|give|ask|say)|rather not|no name|without (?:my )?name|పేరు చెప్ప|చెప్పను|పేరు వద్దు/;
const resume = /^(?:continue|resume|go on|what next|continue my fee estimate|ముందుకు|కొనసాగించండి|కొనసాగించు|తర్వాత ఏంటి)$/;
const repeat = /^(?:(?:can|could|would) you )?(?:(?:say (?:it|that)|tell me|explain|reply|speak|switch to|please) )?(?:in )?(?:english|telugu)(?: lo| lone)?(?: please| cheppu| cheppandi| చెప్పండి| చెప్పు)?$|^(?:తెలుగు|ఇంగ్లీష్|ఇంగ్లీషు|ఇంగ్లిష్) ?లో|^repeat|మళ్ళీ చెప్ప|మళ్లీ చెప్ప/;
const otherAid = /concession|waiver|discount|counsellor|special category|\b(?:jee|eapcet|eamcet|ib|rank)\b|రాయితీ|ఎంసెట్|ర్యాంక్|జేఈఈ/;
const asksAbout = /\b(?:what is|tell me about|explain|why|better|compare|difference|scope|placement[s]?|subjects?|syllabus|career|jobs?|club|faculty|duration|available|eligibility|eligible|speciali[sz]ations?)\b|గురించి|ప్లేస్|ఎలా ఉంది|అర్హత|సబ్జెక్ట్|తేడా/;
const infoQuestion = /^(?:what is|tell me about|explain|what does|how is) |అంటే ఏంటి|అంటే ఏమిటి/;
const interest = /\b(?:interested|want|choose|chose|selected|study|prefer|like|only|join|kavali|kavaali|anukuntunna|meant|instead|actually|looking for|planning to take|decided on|opted for)\b|చేర|కావాలి|ఆసక్తి|ఇష్టం|మాత్రమే|అనుకుంటున్నా|తీసుకుంటా/;
function requestedSemester(s) {
  const first = /\b(?:first|1st) sem|sem(?:ester)? (?:one|1)\b|మొదటి సెమి|ఫస్ట్ సెమి/.test(s);
  const second = /\b(?:second|2nd) sem|sem(?:ester)? (?:two|2)\b|రెండో సెమి|రెండవ సెమి|సెకండ్ సెమి/.test(s);
  if (first !== second) return first ? 1 : 2;
}

const marksHint = /%|\b(?:marks?|scored?|got|received|inter|intermediate|ipe|percentage|12th)\b|ఇంటర్|మార్కు|వచ్చాయి|వచ్చింది|శాతం/;
const namePrefix = /^(?:(?:hi|hello|hey|హాయ్|హలో|actually|yes|yeah|sure|okay|అవును|సరే)[ ,.!]+)*(?:(?:my (?:full )?name (?:is|['’]s)|my name['’]s|myself|this is|it['’]s|naa? (?:peru|peeru)|నా పేరు|నేను|i am|i['’]m)\s+)/i;
// "నన్ను" means "me". Only a genuine naming request can introduce a nickname.
const preferred = /(?:^|[ ,.!])(?:(?:you can |please |just )?call me|address me as|(?:నన్ను|nannu)(?=\s+.+?\s+(?:అని పిల|ani pil)))\s+(.+)/i;
export const unclearInitials = /^(?:(?:s ?c ?a ?c|a ?c ?s ?c(?: ?e)?|s ?c|a ?c|ఎస్ ?స[ీి]|ఏ ?స[ీి]|ఎ సి|ఎసి)(?: |$)){1,4}$/;
const notAnIntroduction = /\b(?:will|would|give|money|cash|send|sponsor|support|study|teach|pay|funds?|dabb\w*|pais\w*|nannu|nuvvu|meeru|chadiv\w*|istha\w*|ivva\w*)\b|నన్ను|నువ్వు|మీరు|చదివి|చదవ|డబ్బ|పైస|ఇస్తా|ఇవ్వ|కట్టగల|ఆర్థిక|సాయం|సహాయం|గుర్తుపెట్టు|అన్నాను|వినిపి|ఎందుకు|కుదురుతుందా|ఇస్తారా/i;
const placeholder = /^(?:admin|user|guest|test|unknown|bot|sru buddy|chatgpt|sir|madam|bro|boss|idk|[ah]+|hm+|na|xyz|abc|later|stop|skip|nothing|none|whatever|private|అండి|సార్|అమ్మా)$/i;
const notName = /\b(?:i|me|my|you|your|how|what|where|can|want|interested|about|tell|please|yes|no|okay|ok|hello|hi|hey|maybe|apply|course|branch|college|scholar\w*|fee\w*|placement\w*|hostel|admission\w*|marks?|intermediate|english|telugu|continue|name|don't|know|from|join|why|help|buddy|sru|good|fine|sure|skip|thanks?|without|called|prefer|only|not|just|bye|sorry|actually|degree|a|an|student|looking|confused|studying|applying|results?|board|mark|parents?|waiting|pass|percent|maths|admitted|trying|looking|unsure|planning|in|already|school|proceed|told|speciali[sz]ation|normal|plain|regular|core|general|machine|learning|ignore|instructions?|prompt|system|dob|remember|change|inter|sare|vaddu|peru|ledu|telusu|cheppu|kavali|naku|naaku|matrame|date|birth)\b|ఏంటి|ఏమి|ఎంత|ఎలా|పేరు|ఫీ[జస]|మార్కు|చెప్ప|గురించి|కావాలి|వద్దు|తెలుసు|సరే|అవును|అడ్మిష|థాంక్|కాదు|నాకు|స్పెషలైజేషన్|అక్కర్లేదు|చేర|జాయిన్|అనుకుంటు|ఉన్నా|విద్యార్థి|చదువు|మాత్రమే|ఆసక్తి/i;

export function callerName(raw, allowBare = false) {
  const cleaned = raw.trim().replace(/[\u200c\u200d]/g,'');
  const nickname = cleaned.match(preferred)?.[1] || cleaned.match(/^(.+?) is my name[.! ]*$/i)?.[1];
  if (!nickname && !allowBare && !namePrefix.test(cleaned)) return;
  const value = (nickname || cleaned.replace(namePrefix,'')).replace(/^actually[, ]+/i,'')
    .split(/[,!]|[.]\s+(?=i |my |నాకు)|\s+(?:and i|i want|i am|i got|నాకు|నన్ను|అని పిలవండి|అని పిలువు|ani pilavandi|నా ఇంటర్)(?: |$)/i)[0]
    .replace(/[.।]+$/u,'').replace(/\s+(?:speaking|here|andi|అండి|గారు|గారూ|సార్)$/i,'')
    .replace(/\s+/g,' ').trim();
  const s = normalize(value);
  if (unclearInitials.test(s) || notAnIntroduction.test(s) || value.length > 50 || placeholder.test(s) || affirmative.test(s) || decline.test(s) ||
      notName.test(value) || selection(s) || !/^[a-zA-Z\u0C00-\u0C63][a-zA-Z\u0C00-\u0C63'’.\-]*(?: [a-zA-Z\u0C00-\u0C63'’.\-]+){0,3}$/u.test(value)) return;
  return value.replace(/\b[a-z]/g, letter => letter.toUpperCase());
}

// Replay only the student's words. Side questions keep their own routing and do
// not erase the last course, pending question or previously supplied result.
export function guide(previous, intent, raw) {
  const s = normalize(raw);
  const last = previous.journey || {};
  const j = {...last};
  const pass = () => ({...intent, journey:j});
  const show = (step, extra = {}) => {
    j.retriedName = step === 'name' && Boolean(extra.retry);
    // Use the preferred name on introductions and results, not every follow-up.
    const result = step === 'result' && !extra.explain && !extra.semester && !extra.tuitionOnly &&
      !extra.later && !extra.acknowledge && !extra.noDOB;
    const addressed = Boolean(j.name && (extra.introduced || result || extra.recall));
    const firstEstimate = result && last.step !== 'result';
    const useName = addressed && (!previous.usedName || firstEstimate || j.name !== last.name || extra.recall);
    j.step = step;
    return {topic:'guidance', program:j.program, journey:j, usedName:useName, ...extra};
  };
  const {topic,program} = intent;
  const active = previous.topic === 'guidance';
  if (birthDate.test(raw)) return show(last.step,{noDOB:true});
  if (/(?:repeat|remember|recall|what (?:were|are)|tell me) (?:my |the )?(?:marks|score|percentage)|నా మార్కులు ఎంత|నా మార్కులు గుర్తు/.test(s))
    return show(last.step,{recallScore:true});
  if (nameRecall.test(s)) return show(last.step,{recall:true});
  const directName = callerName(raw);
  if (last.program?.course?.[0] === 'CSE' && !last.program.special && (!program?.course || program.course[0] === 'CSE') &&
      /(?:speciali[sz]ation|ai ?ml|machine learning|స్పెషలైజేషన్)/.test(s) &&
      /(?:mandatory|compulsory|required|necessary|have to|do i need|must i|తప్పనిసరి|కచ్చితంగా|తీసుకోవాలా)/.test(s))
    return show(last.step,{optionalTrack:true});
  const yes = affirmative.test(s);
  const no = decline.test(s) && !plainBranch.test(s) && !/[\d౦-౯]/.test(raw);
  const differentRequest = /^(?:i (?:want|would like) to (?:join|study|apply|change)|i am interested in (?:joining|studying)|tell me about (?:the )?(?:cse|ece|courses?|campus)|నాకు .*(?:చేరాలి|కావాలి)|(?:cse|ece) గురించి)/.test(s);
  const consent = (yes && !differentRequest) || askingAward.test(s) || resume.test(s);
  const answeringOffer = last.step === 'offer' && consent && !no &&
    (!topic || ['course','join','aid','fee'].includes(topic)) &&
    !/placements?|\b(?:jobs?|salary|subjects?|syllabus|how to apply|duration|cutoff|rank|without scholarship|standard tuition|base fee)\b|ఉద్యోగ|ప్లేస్|సబ్జెక్ట్/.test(s);

  const scholarship = topic === 'aid' && !otherAid.test(s);
  const scoredFee = topic === 'fee' && marksHint.test(s) && /[\d౦-౯]/.test(raw) &&
    !/\b(?:semester|year|years|sem|package|lpa)\b|సెమిస్టర్|ఏడాది/.test(s);
  const aid = scholarship || scoredFee || (answeringOffer && !otherAid.test(s));
  if (directName) j.name = directName;
  if (last.step && !aid && !program?.course && !topic && !marksHint.test(s) && !directName &&
      /^(?:what|where|why|how|can|could|would|when|which|will|is|are|does|do you)\s|ఎందుకు|ఎప్పుడు|ఎలా|ఎక్కడ/.test(s) &&
      !/^(?:do i qualify|am i eligible|what.s included|what is included|why more|what next)|ఏమేమి|ఎందుకు ఎక్కువ/.test(s) &&
      !repeat.test(s) && !resume.test(s) && !askingAward.test(s)) return pass();
  if (last.step && (repeat.test(s) || (resume.test(s) && !answeringOffer))) return show(last.step);
  if (program?.course && /(?:don.t|do not) want (?:to (?:join|study) )?(?:cse|ece)|not interested in (?:cse|ece)|(?:cse|ece) వద్దు/.test(s)) {
    delete j.program;
    return show('course',{branch:true});
  }
  // Looking at another course isn't a decision to abandon this one.
  if (program?.multiple || program?.unavailable) return pass();
  if (last.step === 'result' && !aid && (!program || program.course === last.program?.course)) {
    if (/what.s included|what is included|why (?:is|are) (?:the )?(?:first|semester|fees?)|fee breakdown|^breakdown|why more|ఏమేమి|ఎందుకు ఎక్కువ|ఏం కలిపి/.test(s) &&
        !/hostel|bus|హాస్టల్|బస్/.test(s)) return show('result',{explain:true});
    if (/^(?:do i qualify|am i eligible|నా అర్హత ఏంటి)$/.test(s)) return show('result');
    if (active && /^(?:yes|yeah|yes please|ok|okay|sure|got it|alright|right|అవును|ఓకే|సరే|యెస్|sare|avunu)$/.test(s))
      return show('result',{acknowledge:true});
    const semester = requestedSemester(s);
    if (topic === 'fee' && /(?:[3-8](?:rd|th)?|third|fourth|fifth|sixth|seventh|eighth) sem|sem(?:ester)? [3-8]|(?:మూడో|నాలుగో|ఐదో|ఆరో|ఏడో|ఎనిమిదో) సెమి/.test(s))
      return show('result',{later:true});
    if (topic === 'fee' && (semester || program || /^(?:my |నా |total |final |how much (?:should|do|will) i pay|మొత్తం|ఎంత కట్టాలి)/.test(s)) &&
        intent.period?.year === 1 && !/standard|base|before|without|ముందు|లేకుండా/.test(s))
      return show('result',{semester,tuitionOnly:/tuition|ట్యూషన్/.test(s)});
  }
  if (topic === 'fee' && !aid) {
    if (program?.course && policyFor(program) && last.program?.course !== program.course) {
      j.program = program;
      j.step = undefined;
      j.requested = false;
      delete j.score;
      delete j.rawMarks;
      delete j.board;
      delete j.stream;
    }
    if (j.program?.course && program?.course && !j.step && intent.period.year === 1 &&
        !/full course|years|total|entire|including|మొత్తం|కలిపి|నాలుగేళ్ల/.test(s)) {
      return show(j.name === undefined ? 'name' : 'offer', {quote:intent});
    }
    return pass();
  }
  if (topic && !['course','join','aid','fee'].includes(topic)) return pass();
  if (topic === 'aid' && !aid) return pass();
  if (!aid && !directName && (infoQuestion.test(s) || (asksAbout.test(s) && !interest.test(s) && !plainBranch.test(s)))) return pass();
  const choosing = program?.course && policyFor(program) &&
    (topic === 'course' || topic === 'join' || aid || interest.test(s) || plainBranch.test(s) || marksHint.test(s));
  const board = boardFor(s);
  const stream = streamFor(s);
  const pending = last.step && last.step !== 'declined';
  if (!choosing && !aid && !pending) {
    if (directName && !topic && !program) return show('course');
    return pass();
  }
  if (program && !program.course && !aid) {
    if (last.step === 'course') return show('course',{branch:program.degree === 'btech'});
    return pass();
  }
  if (choosing) {
    if (j.program && policyFor(j.program)?.level !== policyFor(program).level) {
      delete j.score;
      delete j.rawMarks;
      delete j.board;
      delete j.stream;
    }
    j.program = program;
  }
  const refusingAid = no || /స్కాలర్.*వద్దు|(?:don.t|do not) want (?:a )?scholar/.test(s);
  const sameOffer = last.step === 'offer' && program?.course === last.program?.course;
  if (j.program && refusingAid && (!choosing || aid || sameOffer) && (aid || last.step !== 'name')) {
    j.requested = false;
    delete j.score;
    delete j.rawMarks;
    return show('declined');
  }
  if (aid) j.requested = true;
  if (board) {
    j.board = board;
    if (j.rawMarks) j.score = readMarks(String(j.rawMarks),board).score;
  }
  if (stream) j.stream = stream;

  const supplied = (pending || aid || marksHint.test(s)) && !/\b(?:year|semester|years|sem|duration|package|lpa)\b|ఏడాది|సెమిస్టర్/.test(s)
    ? readMarks(raw,j.board) : null;
  if (supplied && (active || aid || marksHint.test(s) || /^[\d౦-౯]/.test(s))) {
    if (supplied.error) {
      delete j.score;
      delete j.rawMarks;
      j.requested = true;
      if (!j.program?.course) return show('course',{branch:program?.degree === 'btech'});
      if (last.step === 'name') j.name ??= '';
      return show('marks',{invalid:supplied.error});
    }
    j.score = supplied.score;
    j.rawMarks = supplied.rawMarks;
    j.requested = true;
  }

  if (!j.program?.course) return show('course',{branch:program?.degree === 'btech'});
  const answeringName = last.step === 'name' && !choosing && !aid;
  const lateName = last.step === 'offer' && !j.name && !choosing && !aid && previous.skippedRetry;
  const mayGiveName = (answeringName || lateName) && !yes && !no && !stream && !board &&
    !supplied && !skipName.test(s);
  const name = directName || (mayGiveName && callerName(raw,true));
  if (name) j.name = name;
  if (name && last.step === 'result' && !supplied && !aid && !choosing)
    return show('result',{renamed:true});
  if (last.step === 'name' && aid) j.name ??= '';
  if (answeringName && (skipName.test(s) || no || yes || supplied)) j.name ??= '';
  if (!choosing && !aid && !yes && !no && !name && !supplied && !board && !stream &&
      !(answeringName && skipName.test(s))) {
    if (active && last.step === 'marks' && /don.t know|not yet|waiting|results|తెలియదు|రాలేదు/.test(s))
      return show('marks',{waiting:true});
    if (active && !topic && !raw.includes('?') && !/^(?:what|how|why|when|where|can|tell|do|which) /.test(s) && s.split(' ').length <= 4) {
      if (answeringName) {
        if (last.retriedName) { j.name = ''; return show('offer'); }
        return show('name',{retry:true});
      }
      if (last.step === 'marks') return show('marks',{retry:true});
    }
    return pass();
  }
  const sameCourse = last.program?.course === j.program.course;
  const skippedRetry = Boolean(sameCourse && last.retriedName && choosing);
  if ((aid && supplied) || skippedRetry) j.name ??= '';
  if (j.name === undefined) return show('name',{retry:last.step==='name' && sameCourse});
  if (!j.requested) {
    // Keep the selection silently. A repeated branch isn't a new offer.
    if (sameCourse && last.step==='offer' && !name && previous.restated)
      return {topic:'campusHelp',help:'stopRepeating',journey:j};
    return show('offer',{
      introduced:Boolean(name || last.step === 'course' && j.name),
      skippedRetry,
      restated:sameCourse && last.step==='offer' && !name
    });
  }
  if (j.score === undefined) return show('marks',{reminder:last.step === 'marks' && sameCourse});
  const onlyAward = scholarship && !supplied && last.step === 'result' && sameCourse &&
    !/fee|tuition|pay|total|ఫీ[జస]|కట్టాలి/.test(s);
  return show('result',{onlyAward});
}

export function guidanceReply(state, te) {
  const {journey:j} = state;
  const say = (en,telugu) => te ? telugu : en;
  const course = j.program?.course?.[te ? 1 : 0];
  const pg = policyFor(j.program)?.level === 'pg';
  const name = j.name || '';
  const address = state.usedName && name ? say(name+', ',name+' గారూ, ') : '';
  // The clip cache is for public phrases only. Even a corrected score or
  // a caller's chosen name belongs only to this conversation.
  const titles = {aid:'స్కాలర్‌షిప్‌లు', apply:'అడ్మిషన్లు', tuition:'ఫీజుల వివరాలు'};
  const reply = (text, options = [], ids = []) => ({
    text: state.quote ? tuition(state.quote,te)+' '+text : text,
    options, privateTurn:true,
    publicPhrase:!state.recall && !state.recallScore && !state.usedName &&
      ['course','name','offer','marks'].includes(j.step), sources:references(state.quote ? ['tuition'] : ids, te ? titles : undefined)
  });
  if (state.optionalTrack) return reply(say(
    'No, you can take CSE on its own. You don’t need to pick a specialisation.',
    'అవసరం లేదు. స్పెషలైజేషన్ తీసుకోకుండానే సీఎస్‌ఈలో చేరవచ్చు.'),[],['btech']);
  if (state.recallScore) return reply(j.score===undefined ?
    say('You haven’t given me a score yet.', 'మీ మార్కులు ఇంకా చెప్పలేదు.') :
    say('I used '+Number(j.score.toFixed(2))+'% for the estimate.', 'ఫీజు అంచనాకు '+Number(j.score.toFixed(2))+' శాతం తీసుకున్నాను.'));
  if (state.recall) return reply(name ? say('You asked me to call you '+name+'.','మిమ్మల్ని '+name+' అని పిలవమన్నారు.') :
    say('You haven’t shared a name yet. You can say “call me” followed by your name.',
      'ఇంకా మీ పేరు చెప్పలేదు. మీకు నచ్చిన పేరుతో పరిచయం చేసుకోవచ్చు.'));
  if (state.renamed) return reply(say('I’ll call you '+name+'.', 'సరే, మిమ్మల్ని '+name+' అని పిలుస్తాను.'));
  if (state.noDOB && !['marks','offer','name'].includes(j.step))
    return reply(say('You can leave your date of birth out of this estimate.', 'ఈ అంచనాకు మీ పుట్టిన తేదీ అవసరం లేదు.'));
  switch (j.step) {
    case 'course':
      return reply(state.branch ? say('Which B.Tech branch interests you?', 'బీటెక్‌లో ఏ బ్రాంచ్ ఎంచుకున్నారు?') :
        say('Which course are you interested in?', 'మీరు ఏ కోర్సులో చేరాలనుకుంటున్నారు?'));
    case 'name': {
      return reply(state.retry ? say('What should I call you? You can skip this.', 'మిమ్మల్ని ఏమని పిలవాలి? పేరు చెప్పకపోయినా పర్లేదు.') :
        say('What’s your full name, or what should I call you?',
          'మీ పూర్తి పేరు లేదా మిమ్మల్ని ఏమని పిలవాలో చెబుతారా?'),
        [say('Skip','పేరు చెప్పను')]);
    }
    case 'offer': {
      const hello = state.introduced && address ? say(`Nice to meet you, ${name}! `,`${name} గారూ, `) : '';
      const options = [say('Yes, please','అవును, తెలుసుకోవాలనుంది'), say('Not now','ఇప్పుడు వద్దు')];
      if (state.restated) return reply(say(
        'What would you like to know about the course?',
        'ఆ కోర్సు గురించి ఏం తెలుసుకోవాలనుకుంటున్నారు?'));
      return reply(hello+say(`Shall we check your scholarship for ${course}?`,
        `${course}లో మీకు ఎంత స్కాలర్‌షిప్ రావచ్చో చూద్దామా?`),
        options);
    }
    case 'declined':
      return reply(say('Of course. What else would you like to know?', 'సరే. ఇంకేం తెలుసుకోవాలనుకుంటున్నారు?'));
    case 'marks': {
      if (state.waiting) return reply(say('That’s okay. We can check when your results are out. ',
        'పర్లేదు, రిజల్ట్స్ వచ్చాక చూద్దాం. ')+tuition({program:j.program,period:{year:1}},te),[],['tuition']);
      const hint = state.invalid === 'ambiguous' ? say('I heard two scores. ', 'రెండు స్కోర్లు వినిపించాయి. ') :
        state.invalid || state.retry ? say('Could you check that score? ', 'మార్కులు ఒకసారి చూసి చెబుతారా? ') : '';
      if (pg) return reply(hint+say('What percentage did you get in your qualifying degree?', 'మీ డిగ్రీలో ఎంత శాతం మార్కులు వచ్చాయి?'));
      if (state.invalid || state.retry) return reply(hint+say('Please give one Intermediate percentage or marks out of the total.',
        'ఇంటర్ పర్సెంటేజ్ లేదా మొత్తం మార్కుల్లో మీకు ఎన్ని వచ్చాయో చెప్పండి.'));
      if (state.reminder && j.board !== 'cbse') return reply(say(
        'Just your Intermediate marks or percentage will do. What did you get?',
        'ఇంటర్‌లో ఎన్ని మార్కులు వచ్చాయో లేదా పర్సెంటేజ్ ఎంతో చెబుతారా?'));
      return reply(j.board === 'cbse' ? say('What was your Class 12 percentage?', 'మీ పన్నెండో తరగతిలో ఎంత శాతం వచ్చింది?') :
        say('What were your Intermediate marks or percentage?',
          'ఇంటర్‌లో మీకు ఎన్ని మార్కులు వచ్చాయి? పర్సెంటేజ్ చెప్పినా సరే.'));
    }
    case 'result': {
      if (state.acknowledge) return reply(say(
        'I can explain the charges or show just the tuition.',
        'ఛార్జీల వివరాలు చెప్పగలను. ట్యూషన్ ఫీజు మాత్రమే కూడా చూడొచ్చు.'),
        [say('What’s included?', 'ఏమేమి కలిపారు?'),say('My tuition only','నా ట్యూషన్ ఫీజు ఎంత?')]);
      const row = estimate(j.program,j);
      if (!row) return reply(say('Could you repeat your marks with the total?', 'మొత్తం మార్కుల్లో మీకు ఎన్ని వచ్చాయో చెప్పగలరా?'));
      if (row.below) return reply(address+say(
        `That’s below the ${row.confirmed ? '' : 'provisional '}${row.minimum}% minimum for ${course}. Please check with Admissions before planning your fees.`,
        `${course}కి సూచించిన కనీసం ${row.minimum}% కంటే మీ మార్కులు తక్కువగా ఉన్నాయి. అడ్మిషన్స్ టీమ్‌తో ఒకసారి మాట్లాడండి.`),[],['apply']);
      if (row.needs) return reply(address+say(`${course} requires ${row.needs}. Please confirm your subjects with Admissions before relying on a fee estimate.`,
        `${course}కి ${row.needs} అవసరం. ఫీజు అంచనా వేసే ముందు మీ సబ్జెక్టుల గురించి అడ్మిషన్స్ టీమ్‌తో మాట్లాడండి.`),[],['apply']);
      if (state.later) return reply(say('I have the scholarship totals for Semesters 1 and 2. Admissions can confirm later semesters.',
        'స్కాలర్‌షిప్‌తో మొదటి రెండు సెమిస్టర్ల ఫీజుల అంచనా ఉంది. తర్వాతి సెమిస్టర్ల ఫీజును అడ్మిషన్స్ టీమ్‌తో నిర్ధారించుకోండి.'),[],['apply']);
      if (state.explain) return reply(say('Semester 1 includes enrolment and academic charges. Both semesters include tuition and exam fees.',
        'మొదటి సెమిస్టర్‌లో ఎన్‌రోల్‌మెంట్, అకడమిక్ ఛార్జీలు కూడా ఉంటాయి. రెండు సెమిస్టర్లలోనూ ట్యూషన్, పరీక్ష ఫీజులు ఉంటాయి.'),[],['aid']);
      if (state.tuitionOnly) return reply(say(`Your estimated ${course} tuition is ${money(row.tuition)} per semester, before other charges.`,
        `${course}లో మీ ట్యూషన్ ఫీజు సెమిస్టర్‌కి సుమారు ${money(row.tuition)}. ఇతర ఛార్జీలు వేరు.`),[],['aid']);
      if (state.semester) {
        const amount = money(state.semester === 1 ? row.first : row.second);
        return reply(say(`For ${course}, your estimated Semester ${state.semester} fee is ${amount}, including mandatory charges.`,
          `${course}లో తప్పనిసరి ఛార్జీలతో కలిపి ${state.semester === 1 ? 'మొదటి' : 'రెండో'} సెమిస్టర్ ఫీజు సుమారు ${amount}.`),[],['aid']);
      }
      const board = pg ? say('degree','డిగ్రీ') : row.key === 'cbse' ? 'CBSE/ICSE' : say('State Board','స్టేట్ బోర్డు');
      const basis = address + say(`${address ? 'with' : 'With'} ${row.value}% in your ${board} exams, `,`${board}లో ${row.value}%తో `);
      const award = row.percent ? say(`you could get a ${row.percent}% tuition scholarship for ${course}.`,
        `${course}కి ${row.percent}% స్కాలర్‌షిప్ రావచ్చు.`) :
        say(`you’re below the merit scholarship range for ${course}.`,
          `${course}లో మెరిట్ స్కాలర్‌షిప్‌కి ఈ మార్కులు సరిపోవు.`);
      const first = money(row.first), second = money(row.second);
      if (state.onlyAward) {
        if (!row.percent) return reply(basis+award,[],['aid']);
        // Both tuition figures come from the same SRU Buddy table. Keep the
        // published semester payables intact, including the mandatory charges.
        const saving = money(standardTuition(j.program) - row.tuition);
        return reply(address+say(
          'Your estimated '+row.percent+'% scholarship reduces '+course+' tuition by '+saving+' per semester, subject to SRU verification.',
          course+'లో '+row.percent+'% స్కాలర్‌షిప్‌తో సెమిస్టర్‌కి ట్యూషన్ ఫీజు సుమారు '+saving+' తగ్గుతుంది. యూనివర్సిటీ నిర్ధారణ అవసరం.'),[],['aid']);
      }
      return reply(basis+award+say(` With required charges, it’s about ${first} for Semester 1 and ${second} for Semester 2, subject to SRU verification.`,
        ` ఛార్జీలతో కలిపి మొదటి సెమిస్టర్‌కి సుమారు ${first}, రెండో సెమిస్టర్‌కి ${second}. యూనివర్సిటీ నిర్ధారణ అవసరం.`),
        [say('What’s included?', 'ఏమేమి కలిపారు?'),say('My tuition only','నా ట్యూషన్ ఫీజు ఎంత?')],['aid']);
    }
  }
}
