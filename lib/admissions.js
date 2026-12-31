import { normalize, money, plainBranch, selection, tuition } from './tuition.js';
import { boardFor, streamFor, readMarks, estimate, policyFor } from './merit.js';
import { references } from './university.js';

const affirmative = /^(?:yes|yep|yeah|sure|okay|ok|please do|go ahead|tell me|i would like to know|i want to know|please tell me|avunu|avunandi|sare|cheppu|cheppandi|telusukoval[a-z]*|అవును|అవునండి|అవును అండి|సరే|చెప్పండి|చెప్పు|తెలుసుకోవాల|కావాలి)(?: |$)|తెలుసుకోవాలనుంది/;
const decline = /^(?:no|nope|skip|pass|not now|maybe later|no thanks|no thank you|i (?:don't|do not) want (?:it|a scholarship)|vaddu|vaddhu|ledu|వద్దు|వద్దండి|లేదు|ఇప్పుడు వద్దు|అక్కర్లేదు|అవసరం లేదు|తర్వాత)(?: |$)/;
const skipName = /skip|anonymous|prefer not|(?:don.t|do not) (?:want to )?(?:share|give|ask|say)|rather not|no name|without (?:my )?name|పేరు చెప్ప|చెప్పను|పేరు వద్దు/;
const resume = /^(?:continue|resume|go on|what next|continue my fee estimate|ముందుకు|కొనసాగించండి|కొనసాగించు|తర్వాత ఏంటి)$/;
const repeat = /^(?:(?:can|could|would) you )?(?:(?:say (?:it|that)|tell me|explain|reply|speak|switch to|please) )?(?:in )?(?:english|telugu)(?: lo| lone)?(?: please| cheppu| cheppandi| చెప్పండి| చెప్పు)?$|^(?:తెలుగు|ఇంగ్లీష్|ఇంగ్లీషు|ఇంగ్లిష్) ?లో|^repeat|మళ్ళీ చెప్ప|మళ్లీ చెప్ప/;
const otherAid = /concession|waiver|discount|counsellor|special category|\b(?:jee|eapcet|eamcet|ib|rank)\b|రాయితీ|ఎంసెట్|ర్యాంక్|జేఈఈ/;
const asksAbout = /\b(?:what is|tell me about|explain|why|better|compare|difference|scope|placement[s]?|subjects?|syllabus|career|jobs?|club|faculty|duration|available|eligibility|eligible|speciali[sz]ations?)\b|గురించి|ప్లేస్|ఎలా ఉంది|అర్హత|సబ్జెక్ట్|తేడా/;
const infoQuestion = /^(?:what is|tell me about|explain|what does|how is) |అంటే ఏంటి|అంటే ఏమిటి/;
const interest = /\b(?:interested|want|choose|chose|selected|study|prefer|like|only|join|kavali|kavaali|anukuntunna|meant|instead|actually)\b|చేర|కావాలి|ఆసక్తి|ఇష్టం|మాత్రమే|అనుకుంటున్నా|తీసుకుంటా/;
function requestedSemester(s) {
  const first = /\b(?:first|1st) sem|sem(?:ester)? (?:one|1)\b|మొదటి సెమి|ఫస్ట్ సెమి/.test(s);
  const second = /\b(?:second|2nd) sem|sem(?:ester)? (?:two|2)\b|రెండో సెమి|రెండవ సెమి|సెకండ్ సెమి/.test(s);
  if (first !== second) return first ? 1 : 2;
}

const marksHint = /%|\b(?:marks?|scored?|got|received|inter|intermediate|ipe|percentage|12th)\b|ఇంటర్|మార్కు|వచ్చాయి|వచ్చింది|శాతం/;
const namePrefix = /^(?:(?:hi|hello|hey|హాయ్|హలో)[ ,.!]+)?(?:(?:my (?:full )?name is|call me|this is|you can call me|naa? (?:peru|peeru)|నా పేరు|నన్ను)\s+|(?:i am|i['’]m|నేను)\s+)/i;
const notName = /\b(?:i|me|my|you|your|how|what|where|can|want|interested|about|tell|please|yes|no|okay|ok|hello|hi|hey|maybe|apply|course|branch|college|scholar\w*|fee\w*|placement\w*|hostel|admission\w*|marks?|intermediate|english|telugu|continue|name|don't|know|from|join|why|help|buddy|sru|good|fine|sure|skip|thanks?|without|called|prefer|only|not|just|bye|sorry|actually|degree|a|an|student|looking|confused|studying|applying|results?|board|mark|parents?|waiting|pass|percent|maths|admitted|trying|looking|unsure|planning|in|already|school|proceed)\b|ఏంటి|ఏమి|ఎంత|ఎలా|పేరు|ఫీ[జస]|మార్కు|చెప్ప|గురించి|కావాలి|వద్దు|తెలుసు|సరే|అవును|అడ్మిష|థాంక్|కాదు|నాకు|అక్కర్లేదు|చేర|జాయిన్|అనుకుంటు|ఉన్నా|విద్యార్థి|చదువు|మాత్రమే|ఆసక్తి/i;

export function callerName(raw, allowBare = false) {
  if (!allowBare && !namePrefix.test(raw)) return;
  const value = raw.trim().replace(/[\u200c\u200d]/g,'').replace(namePrefix,'').split(/[,!]|\s+(?:and i|i want|i am|i got|నాకు|నన్ను|అని పిలవండి|నా ఇంటర్)(?: |$)/i)[0]
    .replace(/[.।]+$/u,'').replace(/\s+/g,' ').trim();
  if (value.length > 50 || notName.test(value) || selection(normalize(value)) || !/^[a-zA-Z\u0C00-\u0C63][a-zA-Z\u0C00-\u0C63'’.\-]*(?: [a-zA-Z\u0C00-\u0C63'’.\-]+){0,3}$/u.test(value)) return;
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
    j.step = step;
    return {topic:'guidance', program:j.program, journey:j, ...extra};
  };
  const {topic,program} = intent;
  const active = previous.topic === 'guidance';
  const directName = callerName(raw);
  const scholarship = topic === 'aid' && !otherAid.test(s);
  const scoredFee = topic === 'fee' && marksHint.test(s) && /[\d౦-౯]/.test(raw) &&
    !/\b(?:semester|year|years|sem|package|lpa)\b|సెమిస్టర్|ఏడాది/.test(s);
  const aid = scholarship || scoredFee;
  if (directName) j.name = directName;
  if (last.step && (repeat.test(s) || resume.test(s))) return show(last.step);
  if (program?.course && /(?:don.t|do not) want (?:to (?:join|study) )?(?:cse|ece)|not interested in (?:cse|ece)|(?:cse|ece) వద్దు/.test(s)) {
    delete j.program;
    return show('course',{branch:true});
  }
  if (program?.multiple || program?.unavailable) return {...intent,journey:{name:j.name}};
  if (last.step === 'result' && !aid && (!program || program.course === last.program?.course)) {
    if (/what.s included|what is included|why (?:is|are) (?:the )?(?:first|semester|fees?)|fee breakdown|^breakdown|why more|ఏమేమి|ఎందుకు ఎక్కువ|ఏం కలిపి/.test(s) &&
        !/hostel|bus|హాస్టల్|బస్/.test(s)) return show('result',{explain:true});
    if (/^(?:do i qualify|am i eligible|నా అర్హత ఏంటి)$/.test(s)) return show('result');
    const semester = requestedSemester(s);
    if (topic === 'fee' && /(?:[3-8](?:rd|th)?|third|fourth|fifth|sixth|seventh|eighth) sem|sem(?:ester)? [3-8]|(?:మూడో|నాలుగో|ఐదో|ఆరో|ఏడో|ఎనిమిదో) సెమి/.test(s))
      return show('result',{later:true});
    if (topic === 'fee' && (semester || program || /^(?:my |నా |total |final |how much (?:should|do|will) i pay|మొత్తం|ఎంత కట్టాలి)/.test(s)) &&
        intent.period?.year === 1 && !/standard|base|before|without|ముందు|లేకుండా/.test(s))
      return show('result',{semester,tuitionOnly:/tuition|ట్యూషన్/.test(s)});
  }
  if (topic === 'fee' && !scoredFee) {
    if (program?.course && policyFor(program) && last.program?.course !== program.course) {
      j.program = program;
      j.step = undefined;
      j.requested = false;
      delete j.score;
      delete j.rawMarks;
      delete j.board;
      delete j.stream;
    }
    if (program?.course && previous.topic === 'fee' && !previous.program?.course &&
        !/fees?|tuition|ఫీ[జస]/.test(s)) {
      return show(j.name === undefined ? 'name' : 'offer', {quote:intent});
    }
    return pass();
  }
  if (topic && !['course','join','aid','fee'].includes(topic)) return pass();
  if (topic === 'aid' && !aid) return pass();
  if (!aid && (infoQuestion.test(s) || (asksAbout.test(s) && !interest.test(s) && !plainBranch.test(s)))) return pass();
  const choosing = program?.course && policyFor(program) &&
    (topic === 'course' || topic === 'join' || aid || interest.test(s) || plainBranch.test(s) || marksHint.test(s));
  const yes = affirmative.test(s);
  const no = decline.test(s) && !/(?:\d|[౦-౯])/.test(raw);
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
  if (j.program && (no || /(?:స్కాలర్.*వద్దు|don.t want (?:a )?scholar)/.test(s)) &&
      (!choosing || aid) && (aid || last.step !== 'name')) {
    j.requested = false;
    delete j.score;
    delete j.rawMarks;
    return show('declined');
  }
  if (aid || (pending && yes && !no && !choosing && last.step !== 'name')) j.requested = true;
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
  const name = directName || (answeringName && !yes && !no && !stream && !board && !supplied && callerName(raw,true));
  if (name) j.name = name;
  if (last.step === 'name' && aid) j.name ??= '';
  if (answeringName && (skipName.test(s) || no || yes || supplied)) j.name ??= '';
  if (!choosing && !aid && !yes && !no && !name && !supplied && !board && !stream &&
      !(answeringName && skipName.test(s))) {
    if (active && last.step === 'marks' && /don.t know|not yet|waiting|results|తెలియదు|రాలేదు/.test(s))
      return show('marks',{waiting:true});
    if (active && !topic && ['name','marks'].includes(last.step) && !s.includes(' ') && !raw.includes('?')) return show(last.step,{retry:true});
    return pass();
  }
  if (aid && supplied) j.name ??= '';
  if (j.name === undefined) return show('name',{plain:plainBranch.test(s),retry:last.step==='name' && last.program?.course===j.program.course});
  if (!j.requested) return show('offer',{introduced:Boolean(name)});
  if (j.score === undefined) return show('marks');
  return show('result');
}

export function guidanceReply(state, te) {
  const {journey:j} = state;
  const say = (en,telugu) => te ? telugu : en;
  const course = j.program?.course?.[te ? 1 : 0];
  const pg = policyFor(j.program)?.level === 'pg';
  const name = j.name && (te || !/[\u0C00-\u0C7F]/.test(j.name)) ? j.name : '';
  // The clip cache is for public phrases only. Even a corrected score or
  // a caller's chosen name belongs only to this conversation.
  const titles = {aid:'స్కాలర్‌షిప్‌లు', apply:'అడ్మిషన్లు', tuition:'ఫీజుల వివరాలు'};
  const reply = (text, options = [], ids = []) => ({
    text: state.quote ? tuition(state.quote,te)+' '+text : text,
    options, publicPhrase:false, sources:references(state.quote ? ['tuition'] : ids, te ? titles : undefined)
  });
  switch (j.step) {
    case 'course':
      return reply(state.branch ? say('Which B.Tech branch interests you?', 'బీటెక్‌లో ఏ బ్రాంచ్ ఎంచుకున్నారు?') :
        say('Which course are you interested in?', 'మీరు ఏ కోర్సులో చేరాలనుకుంటున్నారు?'));
    case 'name': {
      const opener = state.quote ? '' : state.plain || state.retry
        ? say(`You can choose ${course} on its own. `,`${course} ఒక్కటే ఎంచుకోవచ్చు. `)
        : say(`${course} it is. `,`${course} అనుకుంటున్నారన్నమాట. `);
      return reply(opener+(state.retry ? say('What should I call you?', 'మిమ్మల్ని ఏమని పిలవాలి?') :
        say('Before we continue, what’s your full name or the name you prefer?',
          'మీ పూర్తి పేరు లేదా మిమ్మల్ని ఏమని పిలవాలో చెబుతారా?')),
        [say('Skip','పేరు చెప్పను')]);
    }
    case 'offer': {
      const hello = state.introduced && name ? say(`Nice to meet you, ${name}! `,`${name} గారూ, `) : '';
      return reply(hello+say(`Would you like to check your scholarship eligibility for ${course}?`,
        `${course}లో మీకు ఎంత స్కాలర్‌షిప్ రావచ్చో చూద్దామా?`),
        [say('Yes, please','అవును, తెలుసుకోవాలనుంది'), say('Not now','ఇప్పుడు వద్దు')]);
    }
    case 'declined':
      return reply(say(`Of course. What else would you like to know about ${course}?`,
        `సరే, ${course} గురించి ఇంకేం తెలుసుకోవాలనుకుంటున్నారు?`));
    case 'marks': {
      if (state.waiting) return reply(say('That’s okay. We can check when your results are out. ',
        'పర్లేదు, రిజల్ట్స్ వచ్చాక చూద్దాం. ')+tuition({program:j.program,period:{year:1}},te),[],['tuition']);
      const hint = state.invalid === 'ambiguous' ? say('I heard two scores. ', 'రెండు స్కోర్లు వినిపించాయి. ') :
        state.invalid || state.retry ? say('Could you check that score? ', 'మార్కులు ఒకసారి చూసి చెబుతారా? ') : '';
      if (pg) return reply(hint+say('What percentage did you get in your qualifying degree?', 'మీ డిగ్రీలో ఎంత శాతం మార్కులు వచ్చాయి?'));
      if (state.invalid || state.retry) return reply(hint+say('Please give one Intermediate percentage or marks out of the total.',
        'ఇంటర్ పర్సెంటేజ్ లేదా మొత్తం మార్కుల్లో మీకు ఎన్ని వచ్చాయో చెప్పండి.'));
      return reply(j.board === 'cbse' ? say('What was your Class 12 percentage?', 'మీ పన్నెండో తరగతిలో ఎంత శాతం వచ్చింది?') :
        say('What did you score in Intermediate? A percentage or marks out of the total is fine.',
          'ఇంటర్‌లో మీకు ఎన్ని మార్కులు వచ్చాయి? పర్సెంటేజ్ చెప్పినా సరే.'));
    }
    case 'result': {
      const row = estimate(j.program,j);
      if (!row) return reply(say('Could you repeat your marks with the total?', 'మొత్తం మార్కుల్లో మీకు ఎన్ని వచ్చాయో చెప్పగలరా?'));
      if (row.below) return reply(say(
        `That’s below the ${row.confirmed ? '' : 'provisional '}${row.minimum}% minimum for ${course}. Please check with Admissions before planning your fees.`,
        `${course}కి సూచించిన కనీసం ${row.minimum}% కంటే మీ మార్కులు తక్కువగా ఉన్నాయి. అడ్మిషన్స్ టీమ్‌తో ఒకసారి మాట్లాడండి.`),[],['apply']);
      if (row.needs) return reply(say(`${course} requires ${row.needs}. Please confirm your subjects with Admissions before relying on a fee estimate.`,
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
      const basis = say(`Based on your ${board} score of ${row.value}%, `,`${board}లో ${row.value}%తో `);
      const award = row.percent ? say(`you could get a ${row.percent}% tuition scholarship for ${course}.`,
        `${course} ట్యూషన్ ఫీజుపై మీకు ${row.percent}% స్కాలర్‌షిప్ వచ్చే అవకాశం ఉంది.`) :
        say(`you’re below the merit scholarship range for ${course}.`,
          `${course}లో మెరిట్ స్కాలర్‌షిప్‌కి ఈ మార్కులు సరిపోవు.`);
      const first = money(row.first), second = money(row.second);
      return reply(basis+award+say(` Including mandatory charges, that’s about ${first} for Semester 1 and ${second} for Semester 2, subject to SRU verification.`,
        ` తప్పనిసరి ఛార్జీలతో కలిపి మొదటి సెమిస్టర్‌కి సుమారు ${first}, రెండో సెమిస్టర్‌కి ${second}. అర్హతను యూనివర్సిటీ నిర్ధారిస్తుంది.`),
        [say('What’s included?', 'ఏమేమి కలిపారు?'),say('My tuition only','నా ట్యూషన్ ఫీజు ఎంత?')],['aid']);
    }
  }
}
