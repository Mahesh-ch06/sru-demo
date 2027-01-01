import {normalize,selection} from './tuition.js';
import {references} from './university.js';

// Financial stress is a request for help, even when the utterance also
// contains a price keyword, an amount, or a course. It is never a mark.
const needsHelp=[
  /\b(?:i m|i am|we are|i.m) (?:completely )?broke\b|(?:i|we) (?:have )?(?:nothing|no cash|no savings) (?:left |at all )?(?:for|to)|(?:don.t|do not|no|without|have no).{0,15}\bcash\b|(?:డబ్బ|పైస|మనీ|money|cash|రూపాయ).{0,25}(?:లేవు|లేదు|లేవ్|లేవండి|లేదండి|సరిపో|ఉండదు|లేద|levu|ledu)|(?:లేవు|లేదు).{0,10}(?:డబ్బ|పైస)/,
  /can(?:not|.t| t| not) (?:really )?(?:afford|pay|manage|cover)|unable to (?:pay|afford)|can.t study|how (?:can|will|do) i afford/,
  /(?:don.t|do not|doesn.t|no|not enough|without|lack of|short of|have no|haven.t).{0,24}(?:money|funds|afford|pay)/,
  /(?:pay|afford).{0,20}(?:difficult|hard|impossible)|(?:difficult|struggl\w*|hard).{0,20}(?:pay|afford)|(?:parents|family).{0,22}(?:can.t pay|cannot pay|struggl)/,
  /(?:reduce|lower|waive) (?:my |the )?(?:tuition|fees?)|financial (?:help|support|problem|issue|trouble|difficult|crisis|aid)|financially (?:weak|poor)/,
  /(?:too|very|so) (?:costly|expensive)|(?:poor|low income) (?:family|background|students?)|(?:i am|i.m|we are) poor|too much (?:fee|money)|fees? (?:is |are )?(?:(?:very |too |so )?high|too much)|only (?:pay|afford)|over (?:my|our) budget/,
  /(?:డబ్బ|పైస|సొమ్ము|డబ్భ|దబ్బ).{0,25}(?:లే|సరి|కష్ట|ఉండవు)|(?:ఫీ|ఫిజ|ఫిస|చెల్లించ|కట్ట|చదవ|పే చేయ).{0,36}(?:లేను|లేము|కష్ట|ఇబ్బంది|ఎక్కువ|స్తోమత లేదు|తగ్గ)/,
  /పేద కుటుంబ|ఆర్థిక (?:సహాయం|ఇబ్బంద|సమస్య)|స్తోమత లేదు|కట్టలే|చెల్లించలే|పేదవా|ఫీజు భారం|(?:ఆర్థికంగా|ఇంట్లో).{0,20}(?:వెనుక|ఇబ్బంది|కష్టం)/,
  /(?:pais[ae]|dabb|money|fees?).{0,22}(?:lev|ledu|len|kattale|kastam|kashtam|ekkuva)|kattalenu|kattalemu|bharinchalenu/
];
const loan=/\b(?:loans?|vidya\s*la[kx]sh?mi|vidyalaxmi)\b|లోన్|లోన్లు|రుణం|రుణాలు|అప్పు|విద్యాలక్ష్మి/;
const alternative=/other (?:option|way|help|support)|what else|anything else|still (?:high|too much|expensive)|besides (?:a )?scholarship|ఇంకా (?:ఏం|ఎలా|ఎక్కువ)|వేరే (?:మార్గం|ఆప్షన్)|మరి ఎలా/;
const finances=/\be ?pass\b|reimburs|ఈ ?పాస్|రీయింబర్స్/;
const splitPayment=/instal+ments?|pay (?:in (?:parts|steps)|later|monthly|half)|\bemi\b|వాయిదా|ఇన్[స్]*టాల్|కొంచెం కొంచెం|విడతల/;
const contact=/contact (?:you|sru|the university|admissions|a counsell?or)|helpline|admission\w* (?:number|phone|contact)|counsell?or(?:.s)? (?:number|phone|contact)|phone number|talk to (?:a )?(?:person|human|counsell?or)|కౌన్సిలర్.*నంబ|ఫోన్ నంబ|కాంటాక్ట్|అడ్మిషన్.*నంబ/;
const confirm=/^(?:yes|yeah|yep|sure|ok|okay|please|go ahead|tell me|avunu|sare|cheppu|చెప్పు|చెప్పండి|అవును|అవునండి|సరే|కావాలి|యెస్)(?: |$)/;
const reject=/^(?:no|nope|no thanks|not now|వద్దు|వద్దండి|లేదు|అక్కర్లేదు|ఇప్పుడు వద్దు)(?: |$)/;
const askLoans=/\b(?:repay|interest rate|collateral|guarantor|bank|documents?|emi)\b|ఎంత వడ్డీ|తాకట్టు|డాక్యుమెంట్/;
const refuseLoan=/(?:don.t|do not|not willing to) (?:want|need) (?:a )?loan|without (?:a )?loan|no loan|no debt|(?:don.t|do not) want to borrow|అప్పు వద్దు|లోన్ (?:వద్దు|లేకుండా)/;

// Separate a request to pay for the caller from payment instructions,
// scholarship eligibility and help learning a subject.
const cashWords=/\b(?:cash|money|funds?|rupees?|rs|inr|pais\w*|dabb\w*)\b|₹|డబ్బ|దబ్బ|పైస|రూపాయ|మనీ/;
const giving=/\b(?:give|send|lend|transfer|offer|provide|donate|spare|loan)\b.{0,36}\b(?:me|us|my|some|any|cash|money|funds?|rs|inr|for me)\b|ఇవ్వగల|ఇవ్వండి|ఇవ్వవా|ఇస్త|ఇచ్చేస్త|పంప|అందిస్త|అప్పుగా|ఇయ్య|డబ్బుస్తా|పైసలిస్తా|\b(?:ivv|isth|istaav|istav|istar|pampu|ichche|ichhe)\w*/;
const payForMe=/\b(?:you|u|buddy|please|sru|university|college|anyone|someone) (?:please |just |help me )?(?:pay|cover|fund|sponsor|finance|bear) (?:for )?(?:my|me|us|our|the|this|college|tuition|education|fees?)\b|^(?:pay|cover|fund|sponsor|finance) (?:for )?(?:me|my|our|us)\b|(?:sponsor|fund) (?:my|our) (?:studies|education)|(?:ఫీ[జస]?ు?|fees?|చదువు).{0,26}(?:కడతా(?:వా|రా)|కట్టి ఇ|కట్టిస్తా(?:వా|రా)|కట్టగల(?:వా|రా)|చెల్లిస్తా(?:వా|రా)|చెల్లించగల(?:వా|రా)|పే చేస్తా(?:వా|రా)|కట్టండి|నువ్వు కట్టు|మీరు కట్ట|katta?va|kadath|pay chest)|స్పాన్సర్ (?:చేయ|చేస్త)|(?:నువ్వే|మీరే|నువ్వు|మీరు) (?:నా )?(?:కడతా|కట్టిస్తా|చెల్లిస్తా)|\b(?:you|please) (?:please )?(?:help|support) me financially\b/;
const educateMe=/\b(?:study me|educate me|put me through (?:school|college)|help me (?:to )?(?:study|continue my studies))\b|(?:నన్ను|నాకు).{0,18}చదివి|చదివిస్తా|చదివించగల|చదివించండి|chad[aui]v[iy]s\w*|chad[aui]vinch\w*/;
const institution=/\b(?:sru|university|college|government|institute)\b|యూనివర్సిటీ|కాలేజీ|ప్రభుత్వం/;
// Only these replies take priority over a handbook match. Payment methods
// and detailed eligibility lookups still use the specific university records.
export const prioritySupport=new Set(['cash','cashNext','cashScript','learning','collegeAid','plan','study','funding','offer','options','contact','counsel']);
const moneyContext=new Set(['funding','course','offer','options','cash','cashNext','cashScript','collegeAid','plan','instalments','loans','waiver','epass','counsel']);
const offerNumber=new Set(['options','cash','plan','collegeAid','instalments']);
const wantsNumber=/^(?:yes|sure|ok(?:ay)?|please|go ahead|tell me|send it|yeah|yep|cheppu|avunu|sare|అవును|అవునండి|సరే|చెప్పు|చెప్పండి|కావాలి|యెస్|హా)(?: (?:please|tell me|do|sure|go ahead|give it|send it|the number|number|buddy|cheppu|cheppandi|andi|చెప్పు|చెప్పండి|కావాలి|నంబర్|ఇవ్వండి|అండి))*$/;
const howToContinue=/what (?:do|can|should) i do|what now|how (?:can|will|do|should|could) i (?:still )?(?:study|join|continue|manage|afford|get help|get (?:the )?money|pay)|how (?:can|will) (?:that|it|you) help|^(?:then |so )?(?:how|what next|help me|then what|మరి ఎలా|ఎలా|ఏం చేయాలి|మరి ఏంటి|ela|mari ela)$|ఎలా (?:చదవ|చదువ|కట్ట|చేర|చేయ|మేనేజ్)|ఏం (?:చేయ|చెయ్య)|ela (?:chadav|chaduv|katta|join)/;

function fundingQuestion(s,prior,struggling) {
  const context=moneyContext.has(prior);
  const learning=/\b(?:subject|maths?|physics|chemistry|coding|programming|english|exam|homework|tutor|teach me)\b|సబ్జెక్ట్|పాఠం|నేర్ప|చదువు చెప్ప/.test(s);
  const school=educateMe.test(s) && !learning;
  const cash=cashWords.test(s);
  const unrelated=/\b(?:give|send|pay|lend) (?:it )?to you|(?:give|send|pay|lend) you\b|refund|cashback|salary|stipend|placement|prize|scholarship amount|how much (?:money|cash|scholarship)|how to pay|జీతం|రిఫండ్|ఎంత (?:వస్తు|రావచ్చు)/.test(s);
  const direct=(!unrelated && (payForMe.test(s) || cash && giving.test(s) ||
    /(?:(?:give|send|lend) (?:me|us)|(?:you|please) pay) (?:₹ ?|rs ?|inr ?)?[\d౦-౯]+/.test(s))) ||
    (school && (context || struggling || cash)) ||
    (context && /^(?:then |but |so |can |will |could |would |మరి |అయితే )*(?:you (?:pay(?: instead| it| for me)?|give it to me|sponsor|help me pay)|నువ్వు (?:ఇస్తావా|కడతావా)|మీరు (?:ఇస్తారా|కడతారా)|nuvvu isthava|meeru isthara)$/.test(s));
  if(direct){
    if(institution.test(s) && !/\b(?:you|buddy|u)\b|నువ్వు|మీరు/.test(s)) return 'collegeAid';
    return prior==='cash'?'cashNext':prior==='cashNext'?'cashScript':'cash';
  }
  if(school && !context && !struggling)
    return 'study';
  if(prior==='study' && /fees?|funding|financial|money|paying|ఫీజు|డబ్బ|పైస/.test(s)) return 'plan';
  if ((context || prior==='study') && learning && /help me study|teach me|tutor|నేర్ప|చదువు చెప్ప|^subject$/.test(s))
    return 'learning';
  if(context && (howToContinue.test(s)||/^(?:నేను )?చదువుకోవాలి$|^i (?:still )?want to study$/.test(s)) &&
      !/scholar|hostel|loan|install?ment|application|apply|registration|by card|upi|admission|coding|club|స్కాలర్|లోన్|వాయిదా|అడ్మిషన్/.test(s))
    return prior==='plan'?'counsel':'plan';
}

export function supportTurn(previous,raw) {
  const s=normalize(raw);
  const j={...previous.journey};
  const prior=previous.topic==='support'?previous.help:null;
  const answer=help=>({topic:'support',help,journey:j,program:j.program});
  if (prior && /^(?:repeat|say that again|can you repeat that|one more time|మళ్లీ చెప్పు|మళ్ళీ చెప్పండి|ఇంకోసారి చెప్పండి)$/.test(s)) return answer(prior);
  const struggling=needsHelp.some(re=>re.test(s));
  const need=fundingQuestion(s,prior,struggling);
  if (need) {
    // A rupee amount is never a mark. A request for help is not consent.
    const chosen=selection(s);
    if(!j.program && chosen?.course && /\b(?:study|studying|join|joining|want|chose|selected)\b|చేర|చదవ|చదువు|చదివి/.test(s)) j.program=chosen;
    return answer(need);
  }
  if (contact.test(s) || offerNumber.has(prior) && (wantsNumber.test(s) ||
      /^(?:(?:please|yes|send|tell|give|me|the|their|admissions|ఆ|అవును|వాళ్ల|నాకు) )*(?:number|contact|నంబర్|నెంబరు|నంబరు)(?: please| చెప్పు| చెప్పండి| ఇవ్వండి)?$/.test(s))) return answer('contact');
  if (['contact','cashNext','cashScript','counsel'].includes(prior) && wantsNumber.test(s))
    return answer(prior==='cashNext'?'counsel':'pause');
  if (prior && /what (?:do|can|should) i (?:say|ask)|what (?:should|can) i tell them|ఏం (?:చెప్ప|అడగ)|ఏమని|ఎలా అడగ/.test(s) && !/scholar|courses?|hostel|placements?|స్కాలర్|కోర్సు|హాస్టల్/.test(s)) return answer('counsel');
  if (finances.test(s)) return answer('epass');
  if (refuseLoan.test(s)) return answer('options');
  if (loan.test(s) || prior==='loans' && askLoans.test(s))
    return answer(askLoans.test(s)?'bank':'loans');
  if (splitPayment.test(s) && !struggling) return answer('instalments');
  if (!struggling && /(?:everything|study|education|course|tuition) (?:for )?free|full (?:fee )?waiver|100 ?% scholarship|free seat|ఫ్రీ సీటు|ఉచితంగా|పూర్తి రాయితీ/.test(s))
    return answer('waiver');
  if (!struggling && /how (?:do|can|should|to) (?:i )?pay\b|payment (?:link|process|mode)|ఫీజు ఎలా (?:కట్ట|చెల్లిం)/.test(s))
    return answer('payment');
  if (prior && reject.test(s) && s.split(' ').length<=3) {
    if (prior==='offer') { j.step='declined'; j.requested=false; }
    return answer(prior==='offer'?'options':'pause');
  }
  if (prior==='funding' && confirm.test(s) && s.split(' ').length<4 && !selection(s)) return answer('course');
  if (/(?:work|earn|job).{0,25}(?:part time|while (?:studying|i study)|pay (?:my |the )?fee)|part time (?:work|job)|పార్ట్ టైం|పార్ట్ టైమ్|చదువుతూ ఉద్యోగ|చదువుకుంటూ (?:పని|జాబ్|ఉద్యోగ)|చదువుతూ పని/.test(s))
    return answer('work');
  if ((prior || j.step==='result') && alternative.test(s)) return answer(prior==='options'?'plan':'options');
  if (struggling && ['cash','cashNext','cashScript','collegeAid','plan'].includes(prior))
    return answer(prior==='plan'?'counsel':'plan');
  if (!struggling) return;
  const chosen=selection(s);
  if (chosen?.course && chosen.course[0]!==j.program?.course[0]) {
    j.program=chosen; j.step=undefined; delete j.score; delete j.rawMarks; delete j.board; delete j.stream;
  }
  if (['funding','options','offer','loans'].includes(prior) || ['declined','marks','result'].includes(j.step) || /even (?:with|after)|తర్వాత కూడా/.test(s))
    return answer('options');
  if (!j.program?.course) return answer('funding');
  j.step='offer'; j.requested=false;
  j.name??='';
  return answer('offer');
}

export function supportReply(state,te) {
  const say=(en,telugu)=>te?telugu:en;
  const titles={epass:'తెలంగాణ ఈపాస్',loans:'పీఎం విద్యాలక్ష్మి',apply:'అడ్మిషన్లు',aid:'స్కాలర్‌షిప్‌లు'};
  const reply=(text,ids=[],options=[])=>({text,options,sources:references(ids,te?titles:undefined),publicPhrase:true,privateTurn:true});
  const yesNo=[say('Yes, please','అవును, చెప్పండి'),say('Not now','ఇప్పుడు వద్దు')];
  switch(state.help) {
    case 'cash': return reply(say(
      'I know the fee is a worry. I can’t give you money or pay your fees. Would you like the SRU Admissions number to ask about fee concessions?',
      'ఫీజు గురించి మీ ఆందోళన అర్థమైంది. నేను డబ్బులు ఇవ్వలేను, మీ ఫీజు కట్టలేను. రాయితీల గురించి అడగడానికి అడ్మిషన్స్ నంబర్ చెప్పనా?'),['aid','apply'],yesNo);
    case 'cashNext': return reply(say(
      'I can’t send money. You can call SRU Admissions on 833 100 4040 and ask which concessions could reduce your first semester payment.',
      'నేను డబ్బులు పంపలేను. అడ్మిషన్స్‌కి 833 100 4040 మీద కాల్ చేసి, మొదటి సెమిస్టర్ ఫీజు తగ్గడానికి ఏ రాయితీలు వర్తిస్తాయో అడగండి.'),['apply','aid']);
    case 'cashScript': return reply(say(
      'I can’t pay it myself. You could ask Admissions, “I want to study here, but I can’t cover the first semester. What help can I apply for?”',
      'నేను మీ ఫీజు కట్టలేను. అడ్మిషన్స్‌లో ఇలా అడిగి చూడండి. “ఇక్కడ చదవాలని ఉంది. మొదటి సెమిస్టర్ ఫీజు కట్టలేని పరిస్థితిలో నాకు ఏ సాయం అందొచ్చు?”'),['apply']);
    case 'learning': return reply(say(
      'I can help you explore SRU courses and ways to practise. What are you trying to learn?',
      'ఇక్కడ ఏ కోర్సులు ఉన్నాయో, ఎలా ప్రాక్టీస్ చేయొచ్చో చెప్పగలను. మీరు ఏం నేర్చుకోవాలనుకుంటున్నారు?'));
    case 'collegeAid': return reply(say(
      'SRU offers scholarships and fee concessions. I can’t confirm a cash grant or promise approval. Would you like the Admissions number?',
      'ఎస్ఆర్‌యూలో స్కాలర్‌షిప్‌లు, ఫీజు రాయితీలు ఉన్నాయి. నేరుగా డబ్బులు ఇస్తారని నేను హామీ ఇవ్వలేను. అడ్మిషన్స్ నంబర్ చెప్పనా?'),['aid','apply'],yesNo);
    case 'plan': return reply(say(
      'Ask Admissions how much the first semester would cost after concessions and whether you can pay in parts. Would you like their number?',
      'ముందు రాయితీలు పోగా మొదటి సెమిస్టర్‌కి ఎంత కట్టాలో అడగండి. ఆ మొత్తాన్ని వాయిదాల్లో కట్టొచ్చో కూడా అడగండి. అడ్మిషన్స్ నంబర్ చెప్పనా?'),['aid','apply'],yesNo);
    case 'study': return reply(say(
      'Do you need help paying the fees, or help learning a subject?',
      'మీకు ఫీజు కట్టడానికి సహాయం కావాలా, లేక ఏదైనా సబ్జెక్ట్ అర్థం చేసుకోవడంలో సహాయం కావాలా?'));
    case 'funding': return reply(say(
      'I’m sorry the fee is making it hard to study. Let’s check scholarships and fee concessions. Which course are you considering?',
      'మీ ఇబ్బంది అర్థమైంది. ముందు స్కాలర్‌షిప్ చూద్దాం. ఇతర రాయితీలు కూడా అడగొచ్చు. ఏ కోర్సు అనుకుంటున్నారు?'),['aid','apply','epass']);
    case 'course': return reply(say('Which course are you considering?', 'మీరు ఏ కోర్సు అనుకుంటున్నారు?'));
    case 'offer': return reply(say(
      'I understand. Shall we check how much a scholarship could bring your fee down?',
      'మీ ఇబ్బంది అర్థమైంది. స్కాలర్‌షిప్‌తో ఫీజు ఎంత తగ్గొచ్చో చూద్దామా?'),['aid','apply','epass'],yesNo);
    case 'options': return reply(say(
      'If the fee still feels out of reach, ask Admissions about concessions and check your Telangana ePASS eligibility. Would you like the counsellor’s number?',
      'ఇంకా ఫీజు కట్టడం కష్టంగా ఉంటే, అడ్మిషన్స్ టీమ్‌ని రాయితీల గురించి అడగండి. తెలంగాణ ఈపాస్‌కి అర్హత ఉందో కూడా చూడొచ్చు. కౌన్సిలర్ నంబర్ చెప్పనా?'),['apply','epass'],yesNo);
    case 'waiver': return reply(say(
      'A tuition scholarship can reduce your fee. It doesn’t automatically cover every charge. Admissions can check which concessions apply.',
      'స్కాలర్‌షిప్ వల్ల ట్యూషన్ ఫీజు తగ్గొచ్చు. అన్ని ఛార్జీలు మాఫీ అవుతాయని హామీ లేదు. ఏ రాయితీలు వర్తిస్తాయో అడ్మిషన్స్ టీమ్‌ని అడగండి.'),['aid','apply']);
    case 'payment': return reply(say(
      'Please confirm the payment method and due date directly with SRU Admissions. I can’t collect payments on this call.',
      'ఫీజు ఎలా కట్టాలో, చివరి తేదీ ఎప్పుడో అడ్మిషన్స్ టీమ్‌తో నిర్ధారించుకోండి. ఈ కాల్‌లో పేమెంట్ తీసుకోలేను.'),['apply']);
    case 'loans': return reply(say(
      'You can apply for an education loan through PM Vidyalaxmi. The bank decides approval and repayment terms. I’ve linked the portal here.',
      'పీఎం విద్యాలక్ష్మి పోర్టల్‌లో ఎడ్యుకేషన్ లోన్‌కి అప్లై చేయొచ్చు. ఆమోదం, తిరిగి చెల్లించే షరతులు బ్యాంకు నిర్ణయిస్తుంది. లింక్ ఇక్కడ ఉంది.'),['loans','apply']);
    case 'bank': return reply(say(
      'Ask the lending bank for its interest rate, repayment schedule and document requirements before applying. The PM Vidyalaxmi portal is linked here.',
      'అప్లై చేసే ముందు వడ్డీ, తిరిగి చెల్లించే గడువు, కావాల్సిన పత్రాల గురించి బ్యాంకుని అడగండి. పీఎం విద్యాలక్ష్మి లింక్ ఇక్కడ ఉంది.'),['loans']);
    case 'epass': return reply(say(
      'Check your course and admission category against the Telangana ePASS eligibility rules. Reimbursement depends on your eligibility and approval.',
      'తెలంగాణ ఈపాస్‌లో మీ కోర్సు, సీటు కేటగిరీకి వర్తించే అర్హతలు చూడండి. రీయింబర్స్‌మెంట్ రావాలంటే ఆమోదం అవసరం.'),['epass','apply']);
    case 'instalments': return reply(say(
      'I can’t confirm a payment plan. Admissions can tell you if you can split the semester payment. Would you like their number?',
      'వాయిదాల్లో ఫీజు కట్టొచ్చో లేదో అడ్మిషన్స్ టీమ్‌తో చెక్ చేసుకోవాలి. వాళ్ల నంబర్ చెప్పనా?'),['apply'],yesNo);
    case 'contact': return reply(say('You can call SRU Admissions on 833 100 4040. A counsellor can walk you through your options.',
      'ఎస్ఆర్‌యూ అడ్మిషన్స్ టీమ్‌కి 833 100 4040 మీద కాల్ చేయండి. మీకు ఏ అవకాశాలు ఉన్నాయో వాళ్లు చెబుతారు.'),['apply']);
    case 'counsel': return reply(say(
      'You could say, “I want to study at SRU, but I can’t afford the first semester. Which concessions can I apply for, and when would I need to pay?”',
      'ఇలా అడగండి. “నాకు ఇక్కడ చదవాలని ఉంది, కానీ మొదటి సెమిస్టర్ ఫీజు కట్టడం కష్టంగా ఉంది. నాకు ఏ రాయితీలు వస్తాయి? ఎప్పటిలోగా కట్టాలి?”'),['apply']);
    case 'work': return reply(say('I can’t confirm a paid campus job. Ask Student Welfare about openings before counting on that income for fees.',
      'క్యాంపస్‌లో పార్ట్ టైమ్ ఉద్యోగం దొరుకుతుందని నేను హామీ ఇవ్వలేను. ఖాళీల గురించి స్టూడెంట్ వెల్ఫేర్ టీమ్‌ని అడగండి.'),['apply']);
    case 'pause': return reply(say('Of course. What else is on your mind?', 'సరే. ఇంకేం తెలుసుకోవాలనుకుంటున్నారు?'));
  }
}
