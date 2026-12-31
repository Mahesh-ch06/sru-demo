import { standardTuition } from './merit.js';

// Year one uses the same calculator table as a personalised estimate.
// Standard semester tuition from https://sru.edu.in/fee-scholarship/ (31 Dec 2026).
// Store fees by programme and study year. Missing cells must never inherit a default.
const core = [100000,103000,106000,109000];
const bachelor = [75000,77000,79000,81000];
const science = [50000,51500,53000,54500];
const courses = [
  // English name, Telugu speech, recognition pattern, fees by year, degree
  ['CSE','సీఎస్‌ఈ',/\bcse\b|\bcomputer science(?: and engineering)?\b|కంప్యూటర్ సైన్స్|కంప్యూటర్ సైన్సు/,[170000,174500,179000,183500],'btech'],
  ['ECE','ఈసీఈ',/\bece\b|electronics (?:and )?communication|ఎలక్ట్రానిక్స్ అండ్ కమ్యూనికేషన్/,[135000,139000,143000,147000],'btech'],
  ['EEE','ట్రిపుల్ ఈ',/\beee\b|triple e\b|electrical engineering|ట్రిపుల్ ఈ|ఎలక్ట్రికల్/,core,'btech'],
  ['Mechanical Engineering','మెకానికల్',/\bmech(?:anical)?\b|మెకానికల్|మెకానికల/,core,'btech'],
  ['Civil Engineering','సివిల్',/\bcivil\b|సివిల్/,core,'btech'],
  ['Food Technology','ఫుడ్ టెక్నాలజీ',/food tech|ఫుడ్ టెక్/,core,'btech'],
  ['Biotechnology and AI','బయోటెక్నాలజీ అండ్ ఏఐ',/\bbiotech(?:nology)?\b|బయోటెక్/,core,'btech'],
  ['Engineering Physics','ఇంజినీరింగ్ ఫిజిక్స్',/engineering physics|ఇంజి[ననీ]+రింగ్ ఫిజిక్స్/,core,'btech'],
  ['Applied Chemistry','అప్లైడ్ కెమిస్ట్రీ',/applied chemistry|అప్లైడ్ కెమిస్ట్రీ/,core,'btech'],
  ['AI and Robotics','ఏఐ అండ్ రోబోటిక్స్',/\bai (?:and )?robotics|ఏఐ అండ్ రోబోటిక్స్/,[200000,206000,212000,218000],'btech'],
  ['BBA','బీబీఏ',/\bbba\b/,[75000,77000,79000],'bba'],
  ['BCA','బీసీఏ',/\bbca\b/,bachelor,'bca'],
  ['B.Com','బీకాం',/\bbcom\b/,science.slice(0,3),'bcom'],
  ['B.Sc. Agriculture','బీఎస్సీ అగ్రికల్చర్',/agriculture|వ్యవసాయ|అగ్రికల్చర్/,core,'bsc'],
  ['B.Sc. Computer Science','బీఎస్సీ కంప్యూటర్ సైన్స్',/\bcs\b|computer science|కంప్యూటర్ సైన్స్/,bachelor,'bsc'],
  ['B.Sc. Physics','బీఎస్సీ ఫిజిక్స్',/physics|ఫిజిక్స్/,science.slice(0,3),'bsc'],
  ['B.Sc. Chemistry','బీఎస్సీ కెమిస్ట్రీ',/chemistry|కెమిస్ట్రీ/,science.slice(0,3),'bsc'],
  ['B.Sc. Mathematics and AI','బీఎస్సీ మ్యాథ్స్ అండ్ ఏఐ',/math(?:s|ematics)? and ai|మ్యాథ్స్ అండ్ ఏఐ/,science,'bsc'],
  ['B.Des','బీడిజైన్',/\bbdes\b|fashion design|interior design|ఫ్యాషన్ డిజైన్|ఇంటీరియర్ డిజైన్/,[105000,108000,111000,114000],'bdes'],
  ['MBA','ఎంబీఏ',/\bmba\b/,[150000,154500],'mba'],
  ['MCA','ఎంసీఏ',/\bmca\b/,[75000,77000],'mca'],
  ['M.Tech','ఎంటెక్',/\bmtech\b/,[50000,51500],'mtech'],
  ['M.Sc. Agriculture','ఎమ్మెస్సీ అగ్రికల్చర్',/agriculture|వ్యవసాయ|అగ్రికల్చర్/,[75000,77000],'msc'],
  ['M.Sc. Computer Science','ఎమ్మెస్సీ కంప్యూటర్ సైన్స్',/\bcs\b|computer science|కంప్యూటర్ సైన్స్/,[75000,77000],'msc']
];

export function normalize(value) {
  let s = value.normalize('NFC').toLowerCase().replace(/[\u200c\u200d]/g,'')
    .replace(/[.,?!:;।/&()-]/g,' ').replace(/\s+/g,' ').trim();
  for (const [re,name] of [
    [/బ[ీి]? ?టెక్?|\bb tech\b/g,'btech'],[/ఎం ?టెక్|\bm tech\b/g,'mtech'],
    [/స[ీి]? ?[ఎయ]స్ ?[ఈఇ]|\b(?:c|see) ?(?:s|ess?) ?(?:e|ee)\b|\bcse(?=lo\b|ki\b|only\b)/g,'cse'],
    [/[ఈఇ] ?సీ? ?[ఈఇ]|[ఈఇ] ?సి ?[ఈఇ]|\be c ?e\b|\bec e\b/g,'ece'],
    [/ఈ ?ఈ ?ఈ|\be e e\b/g,'eee'],[/బీ ?బీ ?ఏ|బి ?బి ?ఎ|\bb b ?a\b/g,'bba'],
    [/బీ ?సీ ?ఏ|బి ?సి ?ఎ|\bb c ?a\b/g,'bca'],[/బ[ీి]? ?కా(?:ం|మ్)|\bb com\b/g,'bcom'],
    [/ఎం ?బీ ?ఏ|ఎం ?బి ?ఎ|\bm b ?a\b/g,'mba'],[/ఎం ?సీ ?ఏ|ఎం ?సి ?ఎ|\bm c ?a\b/g,'mca'],
    [/బీ ?ఎస్సీ|\bb sc\b/g,'bsc'],[/ఎం ?ఎస్సీ|\bm sc\b/g,'msc'],[/\bb des\b/g,'bdes'],
    [/\ba i\b|ఏ ?ఐ/g,'ai'],[/\bm l\b|ఎమ్ ?ఎల్|ఎం ?ఎల్/g,'ml'],[/\bs r u\b|ఎస్ ?ఆర్ ?యూ/g,'sru'],[/\bs r\b|ఎస్ ?ఆర్/g,'sr']
  ]) s = s.replace(re, ' '+name+' ');
  return s.replace(/\s+/g,' ').trim();
}

// A student can explicitly decline an optional specialisation in either language.
export const plainBranch = /\b(?:plain|regular|general|core|normal|only|just) (?:btech )?(?:cse|ece|computer science)\b|\b(?:cse|ece) (?:only|alone|core|general|regular|matrame|maathrame)\b|మాత్రమే|జనరల్|రెగ్యులర్|ప్లెయిన్|\b(?:no|without|not|don.t want|do not want) (?:any |a )?(?:ai|ml|machine learning|speciali[sz]ation)|(?:ai|ml|aiml|speciali[sz]ation|స్పెషలైజేషన్) (?:కాదు|వద్దు|వొద్దు|kaadu|vadd?hu|vaddu)/;
const degree = /\b(btech|bca|bba|bcom|bsc|bdes|mba|mca|mtech|msc)\b/;
const specialty = /\b(?:ai ?ml|ai|ml|data science|cyber ?security|vlsi|robotics|machine learning|artificial intelligence)\b|ఏఐ|మెషిన్ లెర్నింగ్|డేటా సైన్స్|సైబర్ సెక్యూరిటీ/;
const unknown = /\b(?:diploma|ph ?d|b ?pharm|pharmacy|medicine|mbbs|law|nursing|b ?arch|architecture|llb|it engineering|bds|mcom|m com|m pharm|arts|aerospace|aeronautical|mass communication|other (?:course|branch)|another course)\b|డిప్లొమా|వేరే కోర్సు/;
export function selection(s, prev = {}) {
  const plain = plainBranch.test(s);
  if (plain && /(?:speciali[sz]ation|\bai\b|\bml\b|స్పెషలైజేషన్)/.test(s) && !/\b(?:cse|ece|computer science)\b|కంప్యూటర్ సైన్స్/.test(s) && ['CSE','ECE'].includes(prev.course?.[0]))
    return {...prev, special:false};
  const corrected = s.replace(/\bnot (?:cse|ece|eee|mba|bca|bba)\b/g,'').split(/కాదు|kaadu|\binstead i meant\b|\bi meant\b/).at(-1).trim() || s;
  const deg = corrected.match(degree)?.[1];
  if (new Set(corrected.match(new RegExp(degree.source,'g')) || []).size>1) return {multiple:true};
  if (!plain && /^(?:not (?:cse|ece|eee)|.*కాదు)$/.test(s)) return {degree:'btech'};
  const out = { degree: deg, course: null, special: false };
  if (unknown.test(corrected)) return { ...out, unavailable:true };
  if (/hospitality|హాస్పిటాలిటీ/.test(s))
    return { degree:'hospitality',course:['Hospitality and Event Management','హాస్పిటాలిటీ అండ్ ఈవెంట్ మేనేజ్‌మెంట్',null,bachelor] };
  if (/\biep\b|international engineering/.test(s))
    return {degree:'iep',course:['International Engineering','ఇంటర్నేషనల్ ఇంజినీరింగ్',null,[170000,175000,180000,185000]]};
  if ((deg || prev.degree)==='bba' && /finance|operations|business analytics|marketing|\bhr\b|speciali[sz]ed/.test(corrected))
    return {degree:'bba',course:['BBA (specialised)','స్పెషలైజ్డ్ బీబీఏ',null,[100000,103000,106000]]};
  if ((deg || prev.degree)==='mba' && /agri ?business|అగ్రి బిజినెస్/.test(corrected))
    return {degree:'mba',course:['MBA in Agri Business','ఎంబీఏ అగ్రి బిజినెస్',null,[100000,103000]]};

  const constraint = deg || (['bsc','msc'].includes(prev.degree) && !/\b(cse|ece|eee)\b/.test(corrected) ? prev.degree : null);
  const matches = courses.filter(([, , pattern, , d]) => (!constraint || constraint===d) &&
    (constraint || !['bsc','msc'].includes(d)) && pattern.test(corrected));
  if (matches.length > 1) return { ...out, multiple:true };
  const course = matches[0];
  if (course) return { ...out, course, degree:course[4], special: !plain && ['CSE','ECE'].includes(course[0]) && specialty.test(corrected) };
  if (specialty.test(s)) {
    if (!deg && ['CSE','ECE'].includes(prev.course?.[0]) && !/fees?|ఫీ/.test(s)) return {...prev,special:true};
    return {...out, degree:deg||'btech',special:true};
  }
  if (deg || /engineering|ఇంజినీరింగ్|ఇంజనీరింగ్/.test(s)) return {...out,degree:deg||'btech'};
  return null;
}

export function period(s, previous = {}) {
  s = s.replace(/(?:మొదటి|రెండో|రెండవ|మూడో|మూడవ|నాలుగో|నాలుగవ) సె(?:మ్|మిస్టర్)/g,'');
  const year = [
    /\b(?:1st|first|1|one) (?:yr|year)|year (?:1|one)\b|మొదటి|ఫస్ట్ ఇయర్|ఒకటో/,
    /\b(?:2nd|second|2|two) (?:yr|year)|year (?:2|two)\b|రెండో|రెండవ|సెకండ్ ఇయర్/,
    /\b(?:3rd|third|3|three) (?:yr|year)|year (?:3|three)\b|మూడో|మూడవ|థర్డ్ ఇయర్/,
    /\b(?:4th|fourth|4|four) (?:yr|year)|year (?:4|four)\b|నాలుగో|నాలుగవ|ఫోర్త్ ఇయర్/
  ].findIndex(r=>r.test(s)) + 1;
  return {year:year || previous.year || 1};
}

export const money = amount => '₹' + amount.toLocaleString('en-IN');
export function tuition({program,period},te) {
  const say = (en,telugu) => te ? telugu : en;
  if (program?.unavailable) return say('I can’t verify a fee for that course. Admissions can confirm it.',
    'ఆ కోర్సు ఫీజు నా దగ్గర లేదు. అడ్మిషన్స్ టీమ్‌తో చెక్ చేయండి.');
  if (program?.multiple) return say('Which course should I check first?', 'ముందు ఏ కోర్సు ఫీజు చెప్పాలి?');
  if (!program?.course) {
    if (program?.special) return say('Which branch is that specialisation under?', 'ఆ స్పెషలైజేషన్ ఏ బ్రాంచ్‌లో తీసుకోవాలనుకుంటున్నారు?');
    if (program?.degree==='btech') return say('Which B.Tech branch are you interested in?', 'బీటెక్‌లో ఏ బ్రాంచ్ అనుకుంటున్నారు?');
    if (program?.degree) return say('Which subject are you interested in?', 'మీరు ఏ సబ్జెక్ట్ తీసుకోవాలనుకుంటున్నారు?');
    return say('Sure, which course are you interested in?', 'తప్పకుండా, మీరు ఏ కోర్సులో చేరాలనుకుంటున్నారు?');
  }
  const [en,teName,,rates] = program.course;
  const {year}=period;
  const rate=year===1 ? (standardTuition(program) ?? rates[0]) : rates[year-1];
  if (!rate) return say('I don’t have a verified fee for that year. Please check the fee schedule.',
    'ఆ ఏడాది ఫీజు నా దగ్గర లేదు. ఫీజుల పేజీలో చెక్ చేయండి.');
  const ordinal=say(['First','Second','Third','Fourth'][year-1],['మొదటి','రెండో','మూడో','నాలుగో'][year-1]);
  const amount=money(rate);
  const base = say(ordinal+'-year '+en+' tuition is '+amount+' per semester.',
    teName+'లో '+ordinal+' ఏడాది ట్యూషన్ ఫీజు సెమిస్టర్‌కి '+amount+'.');
  if (program.special && year > 1) return base+say(' This excludes any specialisation charges.',
    ' స్పెషలైజేషన్ ఛార్జీలు ఇందులో లేవు.');
  return base+say(' Other charges are separate.', ' మిగతా ఛార్జీలు వేరు.');
}

// Only a recognised course identifier can be restored. Always use server data.
export function recallCourse(name,special) {
  const course = courses.find(item=>item[0]===name);
  if (course) return {degree:course[4],course,special:special===true && ['CSE','ECE'].includes(name)};
  if (['Hospitality and Event Management','International Engineering','MBA in Agri Business','BBA (specialised)'].includes(name))
    return selection(normalize(name));
}
