import { campusTurn } from './campus.js';
import { informationTurn,placementFigure,policyAnswer } from './retrieval.js';
import { studentTopic, studentReply } from './student.js';
import { supportTurn, supportReply, prioritySupport } from './support.js';
import { restore } from './call.js';
import { callerName, guide, guidanceReply, withoutBirthDate } from './admissions.js';
import { normalize, selection, period, tuition, plainBranch } from './tuition.js';
import { boardFor, readMarks, policyFor } from './merit.js';
import { references } from './university.js';

const costs = /\b(?:fees?|fees?u|feez|tution|tuition|costs?|charges?|price|expenses?|payable|payment|how much|fees?structure|amount|budget|fess|feesplease)\b|ఫీ[జస]|ఫీ(?: |$)|ఫీజు|ఫీజులు|ఫిజు|ఫిసు|చార్జీ|ఛార్జీ|ఖర్చు|కట్టాలి|చెల్లించాలి|ధర/;
const asksAmount = /\b(?:entha|how much)\b|ఎంత/;
const asksYear = /(?:semester|\bsem\b|yearly|annual|\b(?:first|second|third|fourth|[1-4](?:st|nd|rd|th)?) (?:year|yr)|సెమిస్టర్|సెమ్|ఏడాది|సంవత్సరం|ఇయర్|రెండో|మూడో|నాలుగో)/;
const joining = /\b(?:join(?:ing)?|admissions?|admit|apply|application|enrol[l]?|register|registration|seat)\b|జాయిన్|జాయిన|చేరా|చేరే|చేరడ|అడ్మిష|అప్లై|సీట్|దరఖాస్తు/;
const how = /\b(?:how|process|steps|procedure|ela|yela|link|where|apply)\b|ఎలా|విధానం|ప్రాసెస్|అప్లై|లింక్/;
const detailed = /eligib|documents?|marks?|dates?|deadline|entrance|cut ?off|requirements?|application status|qualif|last day|డాక్యుమెంట్|అర్హత|మార్కు|గడువు|ఎప్పు|పరీక్ష|సర్టిఫికెట్|ఎగ్జామ్/;
const hostel = /hostels?|accommodation|dorms?|room rent|హాస్ట[ల్]|హాస్టళ్ళు|వసతి|రూమ్ రెంట్/;
const scholarship = /schol[ae]r|concession|discount|waiver|eapcet|eamcet|\bjee\b|స్కాలర్|ఉపకార వేతన|రాయితీ|ఎంసెట్/;
const transport = /college bus|bus (?:fees?|charges?|route|time)|transport(?:ation)?|బస్సు ఫీ|బస్ ఫీ|రవాణా|ట్రాన్స్‌పోర్ట్/;
const where = /\b(?:address|location|located|ekkada|adress|pin ?code)\b|where are you|where is (?:the )?(?:university|campus|sr\b|sru\b|college)|అడ్రస్|అడ్రెస్|చిరునామా|ఎక్కడ|లొకేషన్|పిన్ కోడ్/;
const route = /\b(?:reach|directions?|travel|route|come|raavali|ravali|visiting|how to get (?:to|there)|how do i get|way to|by train|by road|by air)\b|ఎలా (?:రా|వెళ్ళ|వెళ్ల|చేరుకో)|రావా|దారి|రూటు|రూట్|చేరుకో|ప్రయాణం/;
const about = /\b(?:about|overview|introduce|gurinchi|tell me more|what is)\b|గురించి|పరిచయం/;
const institution = /\b(?:sr|sru|university|college|campus)\b|యూనివర్సిటీ|యూనివర్సిటి|కాలేజీ|క్యాంపస్/;
const trains = /\b(?:train|railway|rail|station)\b|ట్రైన్|ట్రెయిన్|రైలు|రైల్వే/;
const flights = /\b(?:fly|air|flight|airport|plane)\b|విమాన|ఫ్లైట్|ఎయిర్ ?పోర్ట్/;
const places = [
  ['delhi', /\b(?:delhi|dilli|dehli)\b|ఢిల్లీ|ఢిల్లి|డిల్లీ|దిల్లీ|దిల్లి/],
  ['warangal', /\b(?:warangal|varangal)\b|వరంగ[ల్]|ఓరుగల్లు/],
  ['hanamkonda', /han[au]m[ak]*onda|han[au]m[ak]*konda|హనుమకొండ|హన్మకొండ/],
  ['kazipet', /kazi ?pet|కాజీపేట/],
  ['hyderabad', /hyderabad|\bhyd\b|హైదరాబాద్|హైదరాబాదు/]
];
const isFollowUp = s => /^(?:and |what about |how about |for |then |also |mari |మరి |అయితే |ఆ |దాని |అది |అదే )/.test(s);
const isNameOnly = s => s.split(' ').length < 7 &&
  !/syllabus|subjects|courses|faculty|labs?|scope|placements?|club|sports?|career|jobs?|duration|seats?|difference|compare|better|why|subjects|సిలబస్|జాబ్|క్లబ్|ప్లేస్|సబ్జెక్ట్|ఎలా ఉంది|బాగుందా|గురించి/.test(s);

function roomChoice(s, previous) {
  const ac = /non ?a ?c\b|నాన్ ?ఏసీ|without ac/.test(s) ? false :
    /\ba ?c\b|ఏసీ|ఎసి/.test(s) ? true : previous?.ac;
  const size = /\b(?:four|4|nalugu)\b|నలుగుర|నాలుగు|ఫోర్/.test(s) ? 4 :
    /\b(?:three|3|moodu)\b|ముగ్గుర|మూడు|త్రీ/.test(s) ? 3 :
    /\b(?:two|2|iddaru|double)\b|ఇద్దర|రెండు|టూ/.test(s) ? 2 :
    /\bsingle\b|సింగిల్/.test(s) ? 1 : previous?.size;
  return {ac,size};
}

// Rebuild a small, explicit state from what the caller said. Never infer a
// selection from examples, sources or branches the assistant mentioned.
function entryQuestion(previous,text) {
  const s=normalize(text);
  if (/scholar|fees?|tuition|placement|lateral|diploma|e[ac]mcet|eapcet|jee|cut ?off|attendance|hostel|club|sports|internship|స్కాలర్|ఫీజ|హాజరు|క్లబ్|ఎంసెట్/.test(s)) return;
  const question=/\b(?:can i|may i|could i|can my (?:son|daughter)) (?:still )?(?:get (?:in|admission|a seat)|join|apply|study)|(?:minimum|eligibility|required) (?:marks|percentage|for)|(?:am i|will i be) eligible for|చేరవచ్చా|చేరొచ్చా|జాయిన్ అవ్వచ్చా|సీటు వస్తుందా|కనీసం ఎన్ని మార్కు|అర్హత ఏంటి/.test(s);
  if(!question || !/[\d౦-౯]|eligib|minimum|అర్హత|కనీసం/.test(s)) return;
  const program=selection(s) || previous.journey?.program;
  const policy=policyFor(program);
  if(!policy || !policy.confirmed || !/\bMPC\b/.test(policy.requirement) || /BiPC|PCB/.test(policy.requirement)) return;
  const score=readMarks(text,boardFor(s))?.score;
  return {topic:'entry',program,journey:previous.journey,below:Number.isFinite(score) && score<policy.minimum};
}

function advance(previous, raw) {
  const text = withoutBirthDate(raw);
  // Money worries come before fees, admissions slots and campus lookups.
  // Specific policy questions still get the more detailed handbook answer.
  const support=supportTurn(previous,text);
  if (support && prioritySupport.has(support.help)) return support;
  const detail=campusTurn(text,previous);
  if(detail) return detail;
  const entry=entryQuestion(previous,text);
  if(entry) return entry;
  const info=informationTurn(text,previous);
  if (info) return info;
  if (support) return support;
  const help=studentTopic(normalize(text),previous,text);
  if (help) return {topic:'campusHelp',help,journey:previous.journey};
  return guide(previous,classify(previous,text),text);
}

function classify(previous, raw) {
  const s = normalize(raw);
  const prev = previous || {};
  const selected = prev.journey?.program;
  let chosen = selection(s,prev.program?.course ? prev.program : (selected || prev.program || {}));
  // "B.Tech" after "CSE" confirms the same degree. Do not erase the branch.
  if (selected && chosen?.degree === selected.degree && !chosen.course && !chosen.special &&
      !chosen.unavailable && !chosen.multiple && !/not |కాదు|kaadu|వద్దు|branches|courses|బ్రాంచ్|కోర్సు/.test(s))
    chosen = selected;
  const yes = /^(?:yes|yes please|yeah|sure|okay|ok|please|tell me|avunu|cheppu|sare|అవును|అవునండి|సరే|చెప్పండి|చెప్పు|అవును చెప్పండి|అవును చెప్పు)$/.test(s);
  const no = /^(?:no|no thanks|nope|వద్దు|లేదు|కాదు|ledu|vaddu)$/.test(s);
  if (prev.topic==='travel' && prev.place==='delhi' && !prev.mode && (yes||no))
    return {...prev,mode: yes ? 'flight' : 'train'};
  if (prev.topic==='confirmBranch' && (yes || /^(?:yes|yeah|యెస్|యస్|అవును|అవునండి|హా)(?: |$)/.test(s)))
    return {s,topic:prev.forFees ? 'fee' : 'course',program:selection('cse'),period:period(s)};
  if (prev.topic==='confirmBranch' && no) return {s,topic:prev.forFees ? 'fee' : 'join',program:{degree:'btech'},period:period(s)};
  if (['hostel','separate'].includes(prev.topic) && yes) return {topic:'roomFee',room:{}};
  if (prev.topic==='join' && prev.program?.course && yes)
    return {s,topic:'fee',program:prev.program,period:period(s)};
  if (prev.topic==='apply' && yes) return {s,topic:'join'};
  if (no && ['hostel','apply','join','roomFee'].includes(prev.topic)) return {topic:'next'};
  if (prev.topic==='well' && /^(?:fine|i am fine|i am good|good|great|బాగున్నా[ను]*|బాగున్నాను|నేను బాగున్నాను|bagunna(?:nu)?)$/.test(s)) return {topic:'next'};
  const place = places.find(([,r])=>r.test(s))?.[0];
  const saysFee = costs.test(s) || (asksAmount.test(s) && (chosen || prev.program || prev.topic==='hostel' || hostel.test(s)));
  const mode = flights.test(s) ? 'flight' : trains.test(s) ? 'train' : undefined;
  const askingHow = how.test(s);
  const isRoom = hostel.test(s);
  const isJoin = joining.test(s) && !/చేరుకో/.test(s);
  const roomFollow = prev.topic==='roomFee' &&
    /sharing|non ?ac|ac\b|room|double|single|ఏసీ|షేరింగ్|ఇద్దరు|ముగ్గురు|నలుగురు|\b[1-4]\b|\b(?:one|two|three|four)\b/.test(s);
  const next = {s,program:chosen,place,mode};
  if (/^(?:hi|hello|hey|hai|హాయ్|హలో|నమస్తే|నమస్కారం)(?: (?:there|buddy|బడ్డీ|బడి|sr|sru))*$/.test(s)) return {topic:'greet'};
  if (/^(?:(?:hi|hello|hey|buddy|హాయ్|హలో|బడ్డీ|sr|sru) )*(?:how are you(?: doing)?|ఎలా ఉన్నా[వర][ుూ్]?|ఎలాగున్నారు|ela unnavu?|ela unnaru)(?: buddy)?$/.test(s)) return {topic:'well'};
  if (/^(?:thanks(?: a lot)?|thank you(?: buddy)?|థాంక్స్|ధన్యవాదాలు|థాంక్యూ)$/.test(s)) return {topic:'thanks'};
  if (/who are you|నీ పేరేంటి|మీ పేరేంటి|నువ్వెవరు/.test(s)) return {topic:'identity'};
  if (isRoom && (prev.topic==='fee' || prev.quote || prev.journey?.step==='result') && /include|cover|కలిసి|కలిపి|ఇందులో/.test(s))
    return {topic:'separate'};
  if ((isRoom && (saysFee || asksAmount.test(s))) || roomFollow || (prev.topic==='hostel' && saysFee && !chosen))
    return {...next,topic:'roomFee',room:roomChoice(s,prev.room)};
  if (isRoom) return {...next,topic:'hostel'};
  if (prev.topic==='roomFee' && asksAmount.test(s) && !chosen) return {...prev};
  if ((prev.topic==='busFee'||prev.topic==='bus') && place && !route.test(s))
    return {...next,topic:'busArea'};
  if (transport.test(s) && (!route.test(s)||saysFee)) return {...next,topic:saysFee?'busFee':'bus'};
  if (saysFee && /(?:registration|enrolment|application|admission|exam|mess|library|caution|deposit|transport|bus|management quota) (?:fees?|charges?|cost)|(?:పరీక్ష|అప్లికేషన్|రిజిస్ట్రేషన్|అడ్మిషన్|ఎగ్జామ్|మెస్) ఫీ|refund|installment|instalment|how to pay|ఎలా కట్టాలి/.test(s))
    return {...next,topic:'otherFee'};
  if (scholarship.test(s)) return {...next,topic:'aid',program:chosen||selected||prev.program};
  const feeFollow = (['fee','confirmBranch'].includes(prev.topic) || prev.quote || (prev.topic==='guidance' && prev.program && asksYear.test(s))) && ((chosen && isNameOnly(s)) ||
    (asksYear.test(s) && !detailed.test(s) && isNameOnly(s)) || asksAmount.test(s));
  if (!saysFee && /(?:what|which|available|offer|list|ఏఏ|ఏం|ఏమి|ఎలాంటి|ఏయే|ఉన్నాయి|ఉన్నాయ్)/.test(s) &&
    /branches|programmes|courses|బ్రాంచ్|కోర్సు/.test(s) && !detailed.test(s) && !chosen?.course && !/best|placement|scholar|online|part time|mba|mtech|speciali|pg |postgraduate/.test(s))
    return {...next,topic:(chosen||prev.program)?.degree==='btech'?'branches':'programmes'};
  if (saysFee || (feeFollow && !isJoin && !route.test(s) && !where.test(s))) {
    const linked = ['fee','course','join','apply','aid','guidance'].includes(prev.topic);
    // A new unknown subject must never accidentally get the old course's fee.
    // Inherit only an explicit reference or an otherwise bare follow-up.
    const bare=s.replace(/^(?:okay|ok|yes|yeah|sure|well|so|actually|uh|um|buddy|అవును|సరే|యెస్|హా) /,'').replace(/\b(?:fee[s]?|tuition|amount|cost|price|how|much|the|is|it|its|that|this|there|a|for|i|would|want|like|to|know|tell|just|only|my|final|total|pay|should|me|about|what|and|then|please|can|you|do|of|course|per|full|whole|sem|semester|year|yearly|annual|first|second|third|fourth|[1-4](?:st|nd|rd|th)?|structure|does|will|be|entha|cheppu|cheppandi|naku|naaku|mari|ent[a-z]*|telusukovali)\b/g,'')
      .replace(/ఫీజు[లుకి]*|ఫీజ[స్]*|ఫీ|ఎంత[ో]?|ఉంటుంది|అవుతుంది|ఉంది|చెప్పండి|చెప్పు|నా |ట్యూషన్|మాత్రమే|దాని[కి]*|ఆ కోర్సు|దీని[కి]*|నాకు|మరి|తెలుసుకోవాల(?:ని|ి)|అనుంది|సెమిస్టర్[కి]*|ఏడాది|రెండో|సంవత్సరా[నికి]*|మొదటి|సంవత్సరం|ప్రతి/g,'').trim();
    let program = chosen || (linked && (!bare || (!saysFee && asksYear.test(s))) ? prev.program : null);
    if (!program && !bare && selected && (prev.journey?.step==='result' ||
        /^(?:my |నా |how much (?:do|should|will) i pay)/.test(s))) program=selected;
    if (!plainBranch.test(s) && prev.topic==='fee' && prev.program?.special && !prev.program?.course && ['CSE','ECE'].includes(program?.course?.[0])) {
      program = {...program,special:true};
    }
    // A fresh request for an unknown course must not inherit the previous quote.
    if (!chosen && /(?:different|other|another|instead|వేరే|కాదు)/.test(s)) program=null;
    const reset = (prev.topic!=='fee' && !prev.quote) || (saysFee && !isFollowUp(s) && chosen);
    const scope=period(s, reset ? {} : (prev.period || prev.quote?.period));
    return {...next,topic:'fee',program,period:scope};
  }
  // Only confirm genuinely ambiguous speech, and never reinterpret a known CSE.
  if (/^(?:c ?s ?c|cac|cs|computer|స[ీి] ?[ఎయ]స్ ?స[ీి])(?: లో| lo| only)?$/.test(s)) {
    if (selected?.course?.[0] === 'CSE' || prev.topic === 'confirmBranch')
      return {s,topic:prev.forFees ? 'fee' : 'course',program:selection('cse'),period:period(s)};
    return {s,topic:'confirmBranch',forFees:prev.topic==='fee'};
  }
  const local = place && (/from |stay|live|living|nunchi|nundi|ఉంటు|ఉన్నా|నుంచి|నుండి/.test(s) || s.split(' ').length<=3);
  if ((route.test(s) && !isJoin) || local || (mode && ['travel','address'].includes(prev.topic))) {
    return {...next,topic:'travel', place:place || prev.place, mode:mode || (!place ? prev.mode : undefined)};
  }
  if (where.test(s) && !isJoin && !/office|department|hostel|exam|parking|library|gate|where (?:can|to)|దరఖాస్తు|లైబ్రరీ/.test(s))
    return {...next,topic:'address'};
  if (isJoin && !detailed.test(s) && !/join (?:a |the )?(?:clubs?|sports|hostel)|క్లబ్|క్రీడ/.test(s)) return {...next,topic:askingHow?'apply':'join',program:chosen||selected||prev.program};
  if (chosen && isNameOnly(s) && !detailed.test(s)) {
    return {...next,topic:['join','apply'].includes(prev.topic)?'join':'course'};
  }
  if (about.test(s) && institution.test(s) && !chosen && !/club|sport|library|campus life|rank|placement|courses?|కోర్సు|క్లబ్|ప్లేస్|ర్యాంక్/.test(s)) return {...next,topic:'overview'};
  return next;
}

function travel(state,say) {
  const {place,mode}=state;
  if (place==='warangal') return say(
    'From Warangal, take a cab to SR University in Ananthasagar, Hasanparthy. Which area are you starting from?',
    'వరంగల్‌లో ఏ ఏరియా నుంచి వస్తున్నారు? హసన్‌పర్తి దగ్గర అనంతసాగర్‌లోని క్యాంపస్‌కి క్యాబ్‌లో రావచ్చు.');
  if (place==='kazipet') return say('From Kazipet Junction, take a cab to SR University in Ananthasagar.',
    'కాజీపేట జంక్షన్ నుంచి అనంతసాగర్‌లోని ఎస్ఆర్ యూనివర్సిటీకి క్యాబ్ తీసుకోండి.');
  if (place==='hanamkonda') return say('From Hanamkonda, head towards Hasanparthy by road. The campus is in Ananthasagar.',
    'హనుమకొండ నుంచి హసన్‌పర్తి వైపు రండి. అనంతసాగర్‌లో క్యాంపస్ ఉంటుంది.');
  if (place==='hyderabad' && mode==='flight') return say('From Hyderabad airport, continue towards Warangal by road or rail. Then take a cab to campus.',
    'హైదరాబాద్ ఎయిర్‌పోర్ట్ నుంచి వరంగల్‌కి రోడ్డు మార్గంలో లేదా ట్రైన్‌లో వచ్చి క్యాబ్ తీసుకోవచ్చు.');
  if (mode==='flight') return say('Fly to Hyderabad, then travel to Warangal by road or train. From there take a cab to campus.',
    'హైదరాబాద్‌కి ఫ్లైట్‌లో వచ్చి, అక్కడి నుంచి ట్రైన్‌లో లేదా రోడ్డు మార్గంలో వరంగల్ రండి. అక్కడి నుంచి క్యాబ్ తీసుకోవచ్చు.');
  if (mode==='train') return say('Look for trains to Kazipet Junction or Warangal. From either station take a cab to campus.',
    'కాజీపేట లేదా వరంగల్ వరకు ట్రైన్ చూసుకోండి. ఏ స్టేషన్‌లో దిగినా అక్కడి నుంచి క్యాబ్ తీసుకోవచ్చు.');
  if (place==='delhi') return say('From Delhi, look for a train to Warangal or Kazipet. Would you prefer to fly instead?',
    'ఢిల్లీ నుంచి వరంగల్ లేదా కాజీపేటకి ట్రైన్ చూసుకోవచ్చు. ఫ్లైట్‌లో రావాలనుకుంటున్నారా?');
  if (place==='hyderabad') return say('From Hyderabad, take a train to Kazipet or Warangal, then a cab to campus.',
    'హైదరాబాద్ నుంచి కాజీపేట లేదా వరంగల్‌కి ట్రైన్‌లో వచ్చి, అక్కడి నుంచి క్యాబ్ తీసుకోవచ్చు.');
  return say('Where will you be starting from?', 'మీరు ఎక్కడి నుంచి వస్తున్నారు?');
}

function rent({ac,size},say) {
  if (ac===undefined) return say('Would you prefer an AC or a non-AC room?', 'ఏసీ రూమ్ కావాలా, నాన్ ఏసీ కావాలా?');
  if (!size) return ac ? say('Two, three or four people sharing?', 'ఇద్దరా, ముగ్గురా, నలుగురా?') :
    say('Three or four people sharing?', 'ముగ్గురా, నలుగురా?');
  if (ac ? ![2,3,4].includes(size) : ![3,4].includes(size))
    return say('That sharing option isn’t listed. Would you like another room type?', 'ఆ రూమ్ ఆప్షన్ లిస్టులో లేదు. వేరే షేరింగ్ చూద్దామా?');
  return say('That room type is listed. Admissions can confirm the semester payment and deposits.',
    'ఆ షేరింగ్ రూమ్ లిస్టులో ఉంది. సెమిస్టర్‌కి ఎంత కట్టాలో, డిపాజిట్ ఎంతో అడ్మిషన్స్ టీమ్ చెబుతుంది.');
}

export function conversationContext(history,memory) {
  if (memory) {
    const state=restore(memory);
    const recent=history.slice(-6).filter(h=>h.answer && !callerName(h.user)).map(h=>({
      user:withoutBirthDate(h.user),answer:withoutBirthDate(h.answer)
    }));
    return {state,selected:state.journey?.program?.course?.[0],recent};
  }
  let state = {};
  const recent = [];
  for (const [index,turn] of history.entries()) {
    state = advance(state,turn.user);
    // A call already open during an upgrade may contain an offer spoken
    // by the model. Recover only the pending question, never a course,
    // score, or identity from assistant text.
    const j = state.journey;
    if (j?.program?.course && !j.requested && j.step !== 'declined' && turn.answer &&
        /(?:would you like|do you want|shall (?:we|i)).{0,80}scholarship[^?]*\?|స్కాలర్[^?]*(?:చూద్దామా|చెప్పనా|తెలుసుకోవాలా|ఉందా)\?/i.test(turn.answer)) {
      j.step = 'offer';
      j.name ??= '';
    }
    if (index >= history.length-6 && !['guidance','support'].includes(state.topic) && turn.answer && !callerName(turn.user))
      recent.push({user:withoutBirthDate(turn.user),answer:withoutBirthDate(turn.answer)});
  }
  const selected = state.journey?.program?.course?.[0];
  return {state,selected,recent};
}

export function prepareTurn(text,history,memory) {
  const context=conversationContext(history,memory);
  return {...context,next:advance(context.state,text)};
}

export function dialogue(text,lang,history=[],context=conversationContext(history)) {
  const te=lang==='te-IN';
  const say=(en,telugu)=>te?telugu:en;
  const state=context.next || advance(context.state,text);
  const {topic,program,s}=state;
  const answer=(text,...ids)=>({text,sources:references(ids),publicPhrase:true});
  switch (topic) {
    case 'detail': return {text:te?state.detail.te:state.detail.en,sources:state.detail.sources,publicPhrase:true};
    case 'entry': {
      const minimum=policyFor(program).minimum;
      const course=program.course[te?1:0];
      const response=state.below ? say(
        'That’s below the '+minimum+'% Intermediate minimum listed for '+course+'. Ask Admissions to verify your eligibility before making any payment.',
        course+'కి ఇంటర్‌లో కనీసం '+minimum+'% కావాలి. మీరు చెప్పిన మార్కులు అంతకంటే తక్కువగా ఉన్నాయి. ఫీజు కట్టేముందు అడ్మిషన్స్ టీమ్‌తో అర్హత చెక్ చేసుకోండి.') : say(
        'For '+course+', SRU lists at least '+minimum+'% in Intermediate with MPC. Admissions still has to verify your documents and seat availability.',
        course+'కి ఇంటర్‌లో ఎంపీసీతో కనీసం '+minimum+'% కావాలి. పత్రాలు, సీట్ల లభ్యత చూసి అడ్మిషన్స్ టీమ్ నిర్ధారిస్తుంది.');
      return {...answer(response,'tuition','apply'),privateTurn:true};
    }
    case 'information':
      return state.subject==='placement' ? placementFigure(text,te,context.state) || null : policyAnswer(text,te,state.subject,state.group) || null;
    case 'campusHelp': return studentReply(state.help,te);
    case 'support': return supportReply(state,te);
    case 'guidance': return guidanceReply(state,te);
    case 'greet': return answer(say('Hi! What would you like to know?', 'హాయ్! చెప్పండి, ఏం తెలుసుకోవాలనుకుంటున్నారు?'));
    case 'well': return answer(say('I’m good, thanks! How are you?', 'నేను బాగున్నాను! మీరెలా ఉన్నారు?'));
    case 'thanks': return answer(say('You’re welcome!', 'పర్లేదు, ఇంకేమైనా అడగండి!'));
    case 'next': return answer(say('What else would you like to know?', 'ఇంకేం తెలుసుకోవాలనుకుంటున్నారు?'));
    case 'confirmBranch': return answer(say('Did you mean Computer Science and Engineering, or a different branch?', 'మీరు సీఎస్‌ఈ అంటున్నారా, వేరే బ్రాంచ్ అంటున్నారా?'));
    case 'identity': return answer(say('I’m SRU Buddy, an AI assistant for SR University. What would you like to know?', 'నేను ఎస్ఆర్‌యూ బడ్డీని, యూనివర్సిటీ ఏఐ అసిస్టెంట్‌ని. ఏం తెలుసుకోవాలనుకుంటున్నారు?'));
    case 'fee':
      if (/full course|(?:four|three|two|[234]) (?:years|yrs)|total|entire|including|after scholarship|my (?:net|final)|మొత్తం|కలిపి|నాలుగేళ్ల|నాలుగు సంవత్సరాల/.test(s) && program?.course)
        return answer(say('The total depends on your intake and other charges. Admissions can confirm your final amount.',
          'మొత్తం ఫీజు మీ బ్యాచ్, ఇతర ఛార్జీలపై ఆధారపడుతుంది. అడ్మిషన్స్ టీమ్‌తో చెక్ చేయండి.'),'tuition','apply');
      return answer(tuition(state,te),...(program?.course||program?.unavailable?['tuition']:[]));
    case 'separate':
    case 'roomFee':
      if (topic==='separate' && state.journey?.step === 'result') return answer(say(
        'The semester estimate excludes hostel rent. You can check the room rates separately here.',
        'సెమిస్టర్ ఫీజులో హాస్టల్ ఛార్జీలు లేవు. రూమ్ ఛార్జీలు ఈ లింక్‌లో చూడవచ్చు.'),'roomfees');
      if (topic === 'roomFee') return answer(rent(state.room,say),'roomfees');
      return answer(say('Hostel rent is separate from tuition. Would you like the room rates?',
      'హాస్టల్ ఫీజు వేరు. రూమ్ ఛార్జీలు చెప్పనా?'),'rooms');
    case 'hostel':
      if (detailed.test(s) || /food|mess|wifi|timing|curfew|మెస్|ఫుడ్/.test(s)) return null;
      return answer(say('There are AC and non-AC hostels, subject to availability. Would you like to check room options?',
        'ఏసీ, నాన్ ఏసీ హాస్టళ్లు ఉన్నాయి. ఖాళీలను బట్టి రూమ్ ఇస్తారు. షేరింగ్ వివరాలు చెప్పనా?'),'rooms');
    case 'busArea': return answer(say('For a confirmed fare and pickup point, please check the transport section here.', 'బస్ ఛార్జీ, పికప్ పాయింట్ కోసం ఇక్కడ ట్రాన్స్‌పోర్ట్ వివరాలు చూడండి.'),'bus');
    case 'busFee': return answer(say('Bus fees depend on the route. Which area will you travel from?',
      'బస్ ఫీజు రూట్‌ని బట్టి ఉంటుంది. మీరు ఏ ఏరియా నుంచి వస్తారు?'),'bus');
    case 'otherFee': return answer(say('Admissions can confirm that charge. I’ve linked their page here.',
      'ఆ ఛార్జీని అడ్మిషన్స్ టీమ్‌తో చెక్ చేయండి. లింక్ ఇక్కడ ఇచ్చాను.'),'apply','tuition');
    case 'aid': return answer(say('Scholarships depend on the course and your results. You can check the official calculator here.',
      'స్కాలర్‌షిప్ మీ కోర్సు, మార్కులపై ఆధారపడుతుంది. ఇక్కడ ఇచ్చిన కాలిక్యులేటర్‌లో చెక్ చేయొచ్చు.'),'aid');
    case 'address':
      if (/pin ?code|పిన్ కోడ్/.test(s)) return answer(say('The campus PIN code is 506371.', 'క్యాంపస్ పిన్ కోడ్ 506371.'),'visit');
      return answer(say('SR University is in Ananthasagar, Hasanparthy, near Warangal in Telangana.',
      'ఎస్ఆర్ యూనివర్సిటీ వరంగల్ దగ్గర, హసన్‌పర్తి మండలం అనంతసాగర్‌లో ఉంది.'),'visit');
    case 'travel': return answer(travel(state,say),'visit');
    case 'branches': return answer(say('Options include CSE, ECE, electrical, mechanical and civil engineering. Which one interests you?',
      'సీఎస్‌ఈ, ఈసీఈ, ఎలక్ట్రికల్, మెకానికల్, సివిల్ లాంటి బ్రాంచ్‌లు ఉన్నాయి. మీకు ఏది ఇష్టం?'),'btech');
    case 'programmes': return answer(say('SRU offers engineering, business, computer applications, agriculture and more. Which field interests you?',
      'ఇంజినీరింగ్, మేనేజ్‌మెంట్, కంప్యూటర్ అప్లికేషన్స్, అగ్రికల్చర్ లాంటి కోర్సులున్నాయి. మీకు ఏది ఇష్టం?'),'apply');
    case 'overview': return answer(say('SR University is near Warangal. It offers engineering, business and other programmes. What would you like to study?',
      'ఎస్ఆర్ యూనివర్సిటీ వరంగల్ దగ్గర ఉంది. ఇక్కడ ఇంజినీరింగ్, మేనేజ్‌మెంట్ లాంటి కోర్సులు ఉన్నాయి. మీకు దేనిపై ఆసక్తి ఉంది?'),'apply','visit');
    case 'apply':
      if (program?.course || state.journey?.program?.course) return answer(say(
        'Open the admissions link, choose Apply Now and select your course on the form.',
        'అడ్మిషన్స్ లింక్‌లో అప్లై నౌ నొక్కి, ఫామ్‌లో మీ కోర్సు ఎంచుకోండి.'),'apply');
      return answer(say('Open the admissions link here, select Apply Now and fill in your details. Would you like help choosing a course?',
      'ఇక్కడ ఇచ్చిన అడ్మిషన్స్ లింక్ తెరిచి, అప్లై నౌ నొక్కండి. మీ వివరాలు నింపి అప్లై చేయొచ్చు.'),'apply');
    case 'join':
      if (!program) return answer(say('Great! Which course would you like to join?', 'మంచిది! మీరు ఏ కోర్సులో చేరాలనుకుంటున్నారు?'));
      if (!program.course && program.degree==='btech') return answer(say('Which B.Tech branch interests you?', 'బీటెక్‌లో ఏ బ్రాంచ్ మీద ఆసక్తి ఉంది?'));
      return answer(say('You can apply through the admissions link here. Would you like to check the fees first?',
        'ఇక్కడ ఇచ్చిన అడ్మిషన్స్ లింక్‌లో అప్లై చేయొచ్చు. ముందు ఫీజు తెలుసుకోవాలనుకుంటున్నారా?'),'apply');
    case 'course':
      if (program?.course?.[0]==='CSE' && /what is|tell me about|explain|గురించి|ఏంటి/.test(s))
        return answer(say('CSE covers programming, software and computer systems. You can choose CSE on its own.',
          'సీఎస్‌ఈలో ప్రోగ్రామింగ్, సాఫ్ట్‌వేర్, కంప్యూటర్ సిస్టమ్స్ నేర్చుకుంటారు. సీఎస్‌ఈ ఒక్కటే ఎంచుకోవచ్చు.'),'btech');
      if (program?.special && !program.course) return answer(say('Which branch are you considering for that specialisation?',
        'ఆ స్పెషలైజేషన్ ఏ బ్రాంచ్‌లో తీసుకోవాలనుకుంటున్నారు?'),'special');
      if (program?.degree==='btech' && !program.course && !program.special && /^(?:btech|engineering)$/.test(s))
        return answer(say('Which engineering branch interests you?', 'ఇంజినీరింగ్‌లో ఏ బ్రాంచ్ మీద ఆసక్తి ఉంది?'),'btech');
      if (/^(?:i want |i like |i am interested in |నాకు )?[\w]+(?: కావాలి| లో| లో చేరాలి)?$/.test(s) && program?.course)
        return answer(say('Would you like to know about fees or admissions?', 'ఫీజు గురించి తెలుసుకోవాలా, అడ్మిషన్ గురించా?'));
  }
  return null;
}
