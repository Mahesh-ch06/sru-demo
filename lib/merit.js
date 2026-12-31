// Only inputs are interpreted here. Scholarship percentages, tuition and both
// semester payables come directly from the SRU Buddy calculator export.
import snapshot from './scholarships.json' with {type:'json'};

const ids = new Map(Object.entries({
  CSE:'btech_cse', ECE:'btech_ece', EEE:'btech_eee',
  'Mechanical Engineering':'btech_mech', 'Civil Engineering':'btech_civil',
  'AI and Robotics':'btech_ai_robotics', 'Biotechnology and AI':'btech_biotech',
  'Engineering Physics':'btech_engg_physics', 'Applied Chemistry':'btech_engg_physics',
  'Food Technology':'btech_food_tech', 'International Engineering':'btech_iep',
  'B.Sc. Agriculture':'bsc_agri', 'B.Sc. Computer Science':'bsc_cs',
  'B.Sc. Physics':'bsc_physics', 'B.Sc. Chemistry':'bsc_chemistry',
  'B.Sc. Mathematics and AI':'bsc_maths_ai', 'B.Des':'bdes', 'B.Com':'bcom',
  'Hospitality and Event Management':'bsc_hospitality', BBA:'bba', 'BBA (specialised)':'bba_specialised',
  BCA:'bca', MBA:'mba', 'MBA in Agri Business':'mba_agri', MCA:'mca', 'M.Tech':'mtech',
  'M.Sc. Computer Science':'msc', 'M.Sc. Agriculture':'msc'
}));

export function policyFor(program) {
  return snapshot.programs[ids.get(program?.course?.[0])];
}

export function standardTuition(program) {
  const policy = policyFor(program);
  return policy && snapshot.tables[policy.table].find(row => row.percent === 0)?.tuition;
}

export function boardFor(s) {
  if (/\b(?:cbse|icse|isc)\b|సీ ?బీ ?ఎస్ ?ఈ|సీబీఎస్ఈ|ఐసీఎస్ఈ/.test(s)) return 'cbse';
  if (/\b(?:state ?board|ipe|tsbie|bieap|telangana|andhra pradesh)\b|స్టేట్ బోర్డు?|తెలంగాణ|ఆంధ్రప్రదేశ్/.test(s)) return 'state_board';
}

export function streamFor(s) {
  if (/\b(?:bi ?p ?c|pcb|biology)\b|బై ?పీ ?సీ|బైపీసి/.test(s)) return 'BiPC';
  if (/\b(?:mec|cec|hec|commerce|arts)\b|ఎంఈసీ|సీఈసీ/.test(s)) return 'other';
  if (/\b(?:m ?p ?c|pcm)\b|ఎం ?పీ ?సీ|ఎంపీసి/.test(s)) return 'MPC';
}

// Some transcripts spell out the score. Parse only complete number phrases,
// so a sentence like "one more question" cannot turn into a 1% estimate.
const small = new Map();
for (const words of [
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
  'సున్నా ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పంతొమ్మిది'
]) words.split(' ').forEach((word,i) => small.set(word,i));
const tens = new Map();
for (const words of ['twenty thirty forty fifty sixty seventy eighty ninety','ఇరవై ముప్పై నలభై యాభై అరవై డెబ్బై ఎనభై తొంభై'])
  words.split(' ').forEach((word,i) => tens.set(word,(i+2)*10));
tens.set('తొంబై',90);

function spokenNumber(phrase) {
  const words = phrase.trim().split(/[ -]+/);
  if (phrase === 'one thousand' || phrase === 'వెయ్యి') return 1000;
  let n = 0;
  if (small.has(words[0]) && small.get(words[0]) < 10 && /^(?:hundred|వందల|వందలు)$/.test(words[1])) {
    n = small.get(words.shift()) * 100;
    words.shift();
    if (words[0] === 'and') words.shift();
  } else if (words[0] === 'వంద') {
    words.shift();
    n = 100;
  }
  if (tens.has(words[0])) n += tens.get(words.shift());
  if (small.has(words[0]) && (n % 100 === 0 || small.get(words[0]) < 10)) n += small.get(words.shift());
  if (words[0] === 'point' || words[0] === 'పాయింట్') {
    words.shift();
    if (!words.length || !words.every(w => small.get(w) < 10)) return;
    return Number(n+'.'+words.map(w => small.get(w)).join(''));
  }
  if (!words.length) return n;
}

function spokenMarks(text) {
  if (/\d/.test(text)) return text;
  const phrase = text.replace(/[\u200c\u200d]/g,'').replace(/[.,!?।]/g,' ').trim()
    .replace(/^(?:(?:yes|yeah|sure|అవును|సరే|i (?:got|scored)|my marks are|నాకు|ఇంటర్ ?లో)\s+)+/,'')
    .replace(/\s+(?:in intermediate|వచ్చాయి|వచ్చింది)$/,'').replace(/\s+(?:marks?|మార్కులు)$/,'')
    .replace(/\s*%$/,'').trim();
  const teluguTotal=phrase.match(/^(?:వెయ్యి|వెయ్యికి|వెయ్యిలో|వెయ్యికీ|వెయ్యి కి|వెయ్యి లో) (.+)$/);
  if (teluguTotal) {
    const marks=spokenNumber(teluguTotal[1]);
    if (marks!==undefined) return marks+'/1000';
  }
  const [got,max,...rest] = phrase.split(/ out of /);
  const value = spokenNumber(got);
  if (value === undefined || rest.length) return text;
  if (max) return value+'/'+(spokenNumber(max) ?? '');
  return String(value)+(text.includes('%') ? '%' : '');
}

// Keep decimal points, signs and denominators. Course normalisation strips them.
export function readMarks(raw, board = 'state_board') {
  const text = spokenMarks(raw.toLowerCase().replace(/[౦-౯]/g, n => n.charCodeAt(0)-0xc66)
    .replace(/\b(?:class|grade|std)\s*12\b|\b12th\b|\b10\s*\+\s*2\b|\b[12](?:st|nd) year\b/g,' ')
    .replace(/(\d),(?=\d{3}\b)/g,'$1')
    .replace(/\b(?:per ?cent(?:age)?)\b|శాతం|పర్సెంట్|శాతము/g,'%'))
    // An STT result may join a Telugu suffix with a hyphen, as in "1000-కి 920".
    .replace(/(\d+)\s*[-–—]?\s*(?:లో|కు|కి|కీ|నుంచి)\s*,?\s*(\d+(?:\.\d+)?)/g,'$2/$1')
    .replace(/(\d+)\s*(?:మార్కులు|marks?)?\s*(?:out of|అవుట్ ఆఫ్)\s*(\d+)/g,'$1/$2');
  if (!/\d/.test(text)) return null;
  if (/[-−–]\s*\d|\b(?:rank|percentile|jee|eapcet|eamcet|gpa|cgpa|ssc|10th|ib)\b|ర్యాంక్|ఎంసెట్|జేఈఈ|పదో తరగతి|₹/.test(text))
    return {error:'exam'};
  const numbers = [...text.matchAll(/\d+(?:\.\d+)?/g)];
  const fraction = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (numbers.length !== (fraction ? 2 : 1)) return {error:'ambiguous'};
  let score = Number(numbers[0][0]), rawMarks;
  if (fraction) {
    const max = Number(fraction[2]);
    if (text.includes('%') || max <= 0 || score > max || max > 10000) return {error:'range'};
    score = score / max * 100;
  } else if (text.includes('/') || /(?:^|\s)\.\d/.test(text)) return {error:'range'};
  else if (score > 100) {
    if (text.includes('%') || score > 1000 || !Number.isInteger(score)) return {error:'range'};
    rawMarks = score;
    score = score / (board === 'cbse' && score <= 500 ? 500 : 1000) * 100;
  }
  return {score,rawMarks};
}

export function estimate(program, {score, board = 'state_board', stream}) {
  const policy = policyFor(program);
  if (!policy || !Number.isFinite(score) || score < 0 || score > 100) return null;
  const {minimum, confirmed, requirement, level, table} = policy;
  if (score < minimum) return {below:true, minimum, confirmed};
  const mpc = /\b(?:MPC|PCM)\b/.test(requirement);
  const pcb = /\b(?:BiPC|PCB)\b/.test(requirement) && program.course[0] !== 'Engineering Physics';
  if (stream && (mpc || pcb) && !(mpc && stream === 'MPC' || pcb && stream === 'BiPC'))
    return {needs:mpc ? (pcb ? 'MPC / BiPC' : 'MPC') : 'BiPC'};
  const key = level === 'pg' ? 'state_board' : board;
  const value = Math.round(score*100)/100;
  const rows = snapshot.tables[table];
  const row = rows.find(row => row[key] && value >= row[key][0] && value <= row[key][1])
    ?? rows.find(row => row.percent === 0);
  return {...row, value, key, confirmed};
}
