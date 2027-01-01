import bundle from './handbook.generated.json' with {type:'json'};
import { citations, queryInfo } from './retrieval.js';
import { selection, normalize } from './tuition.js';
import { references } from './university.js';

const rows=new Map(bundle.pages.filter(r=>r.id).map(r=>[r.id,r]));
const brochure=new Map([
  ['CSE','btech_cse'],['ECE','btech_ece'],['EEE','btech_eee'],['Civil Engineering','btech_civil'],
  ['Mechanical Engineering','btech_mech'],['MBA','mba_bba'],['BBA','mba_bba'],['B.Sc. Agriculture','bsc_agri']
]);
const projectClub=bundle.pages.find(p=>p.heading.startsWith('Coding communities / AI/ML Club') &&
  /Python/.test(p.text) && /chatbots/.test(p.text));
const practiceClub=bundle.pages.find(p=>p.heading==='Coding communities / Coding Club' &&
  /weekly practice/.test(p.text) && /beginners/.test(p.text));
const mealTimes=bundle.pages.find(p=>p.heading.includes('Mega Dining') && /Breakfast \| 7:30 AM to 8:30 AM/.test(p.text));
const meals=[
  ['breakfast',/breakfast|tiffin|బ్రేక్ ఫాస్ట్|టిఫిన్|బ్రేక్ఫాస్ట్/,'Breakfast runs from 7:30 to 8:30 AM.','ఉదయం ఏడున్నర నుంచి ఎనిమిదిన్నర వరకు టిఫిన్ ఉంటుంది.'],
  ['lunch',/lunch|లంచ్|మధ్యాహ్న భోజనం/,'Lunch runs from noon to 2 PM.','మధ్యాహ్నం పన్నెండు నుంచి రెండు వరకు లంచ్ ఉంటుంది.'],
  ['snacks',/snacks?|స్నాక్స్/,'Snacks are served from 5 to 6 PM.','సాయంత్రం ఐదు నుంచి ఆరు వరకు స్నాక్స్ ఉంటాయి.'],
  ['dinner',/dinner|డిన్నర్|రాత్రి భోజనం/,'Dinner runs from 7:30 to 8:30 PM.','రాత్రి ఏడున్నర నుంచి ఎనిమిదిన్నర వరకు డిన్నర్ ఉంటుంది.']
];
const topics=[...meals.map(m=>m[0]),'meal','canteen','cafeteria','kiosk','why','program','projects','incubator','concessions','recruiters','stations','video','projectIdea','practiceClub','sportTeam'];
export const validFocus=t=>topics.includes(t)?t:undefined;
export const validBranch=b=>brochure.has(b)?b:undefined;
const current=(p,date)=>p && (!p.from||p.from<=date) && (!p.until||date<=p.until);
const days=/sunday|saturday|monday|tuesday|wednesday|thursday|friday|weekend|today|tomorrow|tonight|ఆదివార|శనివార|సోమవార|మంగళవార|బుధవార|గురువార|శుక్రవార|ఈరోజు|ఈ రోజు|రేపు|వీకెండ్|aadivaar|adivar/;
const price=/price|how much|cost|charges?|amount|ఎంత|ఛార్జీ|ధర|రేటు/;
const timing=/hours|timings?|open|clos|what time|when|ఎప్పుడు|ఎంతసేపు|ఎప్పటి|టైమ|ఎన్ని గంట/;
const more=/^(?:and |but |ok |okay |can you |please |మరి |అయితే |సరే )*(?:what else|tell me more|give me (?:one more|another)|one more|another reason|more reasons|why else|ఇంకా|వేరే కారణ|మరొక|ఇంకో)/;
const why=/why is (?:sru|sr university) (?:a )?(?:good|worth|special)|why (?:should (?:i|we) |would (?:i|we) )?(?:(?:choose|join|pick|consider|study at) )?(?:this university|sr\b|sru\b)|what (?:makes|is (?:so )?special about) sr|worth (?:joining|choosing) sr|ఎందుకు (?:ఇక్కడే|చేర|జాయిన్|ఎంచు|ఎస్ ఆర్|ఎస్ఆర్|sru)|ప్రత్యేకత ఏమిటి|sru.*ఎందుకు|sru enduku/;
const recruiter=/recruit(?:ers?|s)?\b|companies|who hires|కంపెనీ|కంపెనిలు|రిక్రూట|కంపెనీలు/;
const subjectShift=/scholar|tuition|my (?:fee|marks|name)|స్కాలర్|నా (?:పేరు|మార్కులు|ఫీజు)/;

function videoLinks(s,previous) {
  const tag=/hostel|హాస్ట/.test(s)?'Hostels':
    /placement|ప్లేస్/.test(s)?'Placements':/agri|వ్యవసాయ/.test(s)?'School of Agriculture':
    /sports?|క్రీడ/.test(s)?'Sports':/srix|startup/.test(s)?'Startups':
    /festival|fest\b|ఫెస్ట్/.test(s)?'Campus Life':/cse|ai\b/.test(s)?'CS, AI':
    /mba|bba/.test(s)?'MBA':/international/.test(s)?'International Programs':previous.subject==='hostel' && !/campus|tour|క్యాంపస్/.test(s)?'Hostels':'Campus Tour';
  return bundle.reference.videos.filter(v=>v.category.startsWith(tag))
    .sort((a,b)=>Number(/SR University Campus Tour 2026/.test(b.title))-Number(/SR University Campus Tour 2026/.test(a.title)))
    .slice(0,2).map(v=>({title:v.title.split(/[|?!]/)[0].trim().slice(0,52),href:'https://www.youtube.com/watch?v='+v.id}));
}

// Experience is context. Answer the requested activity or choice before
// suggesting beginner help. Separate a project idea from course permission.
function studentGoal(s,last,fact) {
  if (/fee|scholar|marks|tuition|payment|afford|money|job|internship|admission|placement|ఫీ[జస]|స్కాలర్|మార్కు|ఉద్యోగ|డబ్బు|ప్లేస్/.test(s)) return;
  const coding=/python|coding|programming|కోడింగ్|ప్రోగ్రామింగ్|పైథాన్/.test(s);
  const compute=coding||/cse|computer science|software|సాఫ్ట్/.test(s);
  const sport=/cricket|badminton|football|basketball|volleyball|sports|tennis|kabaddi|క్రికెట్|క్రీడ|ఫుట్బాల్|స్పోర్ట్స్/.test(s);
  if ((sport||last==='sportTeam') && /team|trials|tryouts|selections?|టీమ్|జట్టు|ట్రయల్స్/.test(s) &&
      /join|trial|play|eligib|selection|selected|try out|sign up|day scholar|off campus|చేర|ఆడ|ట్రయల్స్/.test(s))
    return fact('sportTeam','SRU has sports facilities beside Block 3. I can’t confirm the team’s selection rules. Ask the sports coordinator about eligibility and the next trials.',
      'బ్లాక్ త్రీ పక్కన స్పోర్ట్స్ ఏరియా ఉంది. టీమ్‌లోకి ఎలా తీసుకుంటారో నా దగ్గర ఖచ్చితమైన వివరాలు లేవు. అర్హత, ట్రయల్స్ గురించి స్పోర్ట్స్ కోఆర్డినేటర్‌ని అడగండి.',
      ['campus.sports'],['sports'],'sports');
  if (/laptops?|ల్యాప్ ?టాప్/.test(s) && /need|compulsory|must i|mandatory|required|bring|కొనాల|తప్పనిసరి|అవసరమా/.test(s))
    return fact(undefined,'I can’t confirm a laptop requirement. Before buying one, ask your department when you’ll need it and which software your classes use.',
      'ల్యాప్‌టాప్ తప్పనిసరో కాదో నాకు ఖచ్చితంగా తెలియదు. కొనేముందు ఎప్పటి నుంచి అవసరమో, ఏ సాఫ్ట్‌వేర్ వాడతారో మీ డిపార్ట్‌మెంట్‌లో అడగండి.');
  if(last==='projectIdea' && /^(?:and |so |మరి )?(?:how (?:can|do|would|should) (?:i|we) (?:start|begin|get started)|what (?:do|should) (?:i|we) do first|where do (?:i|we) start|what next|ఎలా (?:మొదలు|స్టార్ట్)|ఎక్కడి నుంచి|ఇంకా|tell me more)/.test(s) &&
     !/other|another|admission|club|course|క్లబ్|కోర్సు/.test(s))
    return fact(undefined,'Pick five questions your friends ask about campus. One of you can check the answers, another can write the Python code, and a third can try different ways of asking.',
      'క్యాంపస్ గురించి మీ ఫ్రెండ్స్ అడిగే ఐదు ప్రశ్నలు తీసుకోండి. ఒకరు సమాధానాలు చెక్ చేయండి, ఇంకొకరు పైథాన్ కోడ్ రాయండి. మరొకరు ఆ ప్రశ్నల్ని రకరకాలుగా అడిగి టెస్ట్ చేయండి.');
  if(!compute && last!=='practiceClub') return;
  if (/class project|assignment|coursework|final year project|క్లాస్ ప్రాజెక్ట్|అసైన్మెంట్/.test(s) &&
      /allowed|may i|can (?:we|i) use|permission|వాడొచ్చా|వాడవచ్చా/.test(s))
    return fact(undefined,'Your instructor can confirm which tools are allowed for that assignment. Check the project brief before you start.',
      'ఈ ప్రాజెక్ట్‌కి ఏ టూల్స్ వాడొచ్చో మీ ఫ్యాకల్టీని అడగండి. మొదలు పెట్టే ముందు ప్రాజెక్ట్ గైడ్‌లైన్స్ చూడండి.');
  if(projectClub && /what (?:can|could|should|do)|ideas? for|project ideas?|suggest|example|ఏ ప్రాజెక్ట్|ఏం (?:చేయ|తయారు)|ఏమి చేయ/.test(s) &&
      /build|make|project|develop|ప్రాజెక్ట్|తయారు|కలిసి/.test(s) &&
      !/specific|web|hardware|robot|mandatory|compulsory|assignment|final year|startup|business|class project|ఫైనల్|రోబో|వెబ్/.test(s))
    return fact('projectIdea','You could build a small campus chatbot with friends. SRU’s AI and ML Club uses Python for projects like chatbots and image recognition.',
      'మీ ఫ్రెండ్స్‌తో కలిసి క్యాంపస్ గురించి ప్రశ్నలకు జవాబిచ్చే చిన్న చాట్‌బాట్ తయారు చేయొచ్చు. ఇక్కడ ఏఐ ఎంఎల్ క్లబ్‌లో పైథాన్‌తో ఇలాంటి ప్రాజెక్టులు చేస్తారు.',
      ['campus.projects'],[],'events',citations([projectClub]));
  if(practiceClub && /coding club|కోడింగ్ క్లబ్/.test(s) && !/join|register|time|when|where|fees?|coordinator|sign up|చేర|జాయిన్|ఎప్పుడు|ఎక్కడ/.test(s))
    return fact('practiceClub','The Coding Club has weekly practice sessions for beginners and experienced students. You can work through problems with other students and seniors.',
      'కోడింగ్ క్లబ్‌లో ప్రతి వారం ప్రాక్టీస్ సెషన్స్ ఉంటాయి. కొత్తగా నేర్చుకుంటున్నా వెళ్లొచ్చు. మీ ఫ్రెండ్స్, సీనియర్స్‌తో కలిసి ప్రాబ్లమ్స్ సాల్వ్ చేయొచ్చు.',
      ['campus.projects'],['computing'],'events',citations([practiceClub]));
  if (/cse|computer science/.test(s) && /ece|electronics/.test(s) &&
      /choose|better|which|should i|difference|decide|compare|ఏది|ఏ బ్రాంచ్|ఎంచుకో|తేడా/.test(s) &&
      !/speciali|subject|facult|campus|semester|average|package|salary|college/.test(s))
    return fact(undefined,'CSE focuses more on software and algorithms. ECE is closer to circuits and communication systems. Would you rather build an app or work with a physical device?',
      'సీఎస్‌ఈలో సాఫ్ట్‌వేర్, అల్గారిథమ్స్ మీద ఫోకస్ ఎక్కువ. ఈసీఈలో సర్క్యూట్స్, కమ్యూనికేషన్ సిస్టమ్స్ ఉంటాయి. మీకు యాప్ తయారు చేయడం ఇష్టమా, డివైస్‌తో పని చేయడం ఇష్టమా?',
      [],['btech','computing'],'course');
}

// These short exchanges have both English and Telugu renderings. Only an
// allowlisted focus and programme can persist. A question never enrols anyone.
export function campusTurn(raw,previous={},date=new Date().toISOString().slice(0,10)){
  const s=normalize(raw);
  const last=validFocus(previous.focus);
  const lastMeal=meals.find(m=>m[0]===last);
  const mealRequest=meals.find(m=>m[1].test(s));
  const selected=previous.journey?.program?.course?.[0];
  const asked=selection(s)?.course?.[0];
  const branch=validBranch(asked || (['program','projects','incubator','why','recruiters'].includes(last) && previous.aboutBranch) || selected);
  const record=id=>current(rows.get(id),date)?rows.get(id):undefined;
  function fact(focus,en,te,ids=[],links=[],subject,extras=[]) {
    const papers=ids.map(record);
    if(papers.some(p=>!p)) return;
    return {topic:'detail',focus,subject,journey:previous.journey,aboutBranch:branch,
      detail:{en,te,sources:[...references(links),...extras,...citations(papers,papers.map((_,i)=>i))].slice(0,3)}};
  }
  const goal=studentGoal(s,last,fact);
  if(goal) return goal;
  if (/^(?:(?:hey|hi|hello|buddy) )*(?:are you (?:a |an )?(?:human|person|ai|robot|bot|real|real person)|am i (?:speaking|talking) to (?:a |an )?(?:human|person|ai|bot)|who am i (?:speaking|talking) (?:to|with)|who is this|నువ్వు (?:మనిషివా|బాట్|ఏఐ)|మీరు మనిషా|నువ్వు ఎవరు|నువ్వెవరు)/.test(s))
    return fact(undefined,'I’m SRU Buddy, the university’s AI voice assistant. What’s on your mind?',
      'నేను ఎస్ఆర్‌యూ బడ్డీని, యూనివర్సిటీ ఏఐ అసిస్టెంట్‌ని. చెప్పండి, ఏం తెలుసుకోవాలనుకుంటున్నారు?');
  if (/(?:campus|hostel|sru|university|college|tour|show|send|play|link|share|placement|క్యాంపస్|చూపి|హాస్ట|పంపు).*(?:video|వీడియో)|(?:video|వీడియో).*(?:campus|hostel|tour|చూపి|పంపు)|virtual tour|show me (?:the )?campus/.test(s)) {
    const links=videoLinks(s,previous);
    if (links.length) return fact('video','I’ve put the university’s videos in the transcript. You can open them when you’re ready.',
      'యూనివర్సిటీ వీడియోల లింకులు ఇక్కడ పెట్టాను. మీకు వీలైనప్పుడు చూడండి.',[],[],undefined,links);
  }
  if (/ph ?d|doctoral|పీహెచ్/.test(s) && /tuition|fees?|ఫీజ|ఫీస్/.test(s) &&
      !/application|thesis|admission|enrol|registration|అప్లికేషన్|థీసిస్/.test(s)) {
    const f=bundle.reference.doctoral;
    if(current(f,date)) return fact(undefined,
      'PhD tuition is ₹'+f.full+' per semester full time, or ₹'+f.part+' part time. Other charges are separate.',
      'పీహెచ్‌డీకి సెమిస్టర్ ట్యూషన్ ఫీజు ఫుల్ టైమ్ అయితే ₹'+f.full+', పార్ట్ టైమ్ అయితే ₹'+f.part+'. ఇతర ఛార్జీలు వేరుగా ఉంటాయి.',
      ['phd.programme'],['tuition'],'phd');
  }
  if (/^(?:how (?:do|can|should) i pay|how to pay|where (?:do|can) i pay|payment methods?|can i pay (?:by|via|through|using)|ఫీజు ఎలా (?:కట్ట|చెల్లి)|డబ్బులు ఎలా కట్ట)|(?:sraap|upi|net banking|card).*(?:fee|pay|ఫీజు)/.test(s) &&
      !/loan|cannot|can.t|can’t|don.t have|struggling|short of|unable|no money|afford|install?ment|emi\b|cash|hostel|application|deposit|లేవు|లేను|ఇబ్బంది/.test(s))
    return fact(undefined,'If you’re already enrolled, sign in to SRAAP and choose a payment method like UPI, net banking or a card. Never send payment details here.',
      'మీరు ఇప్పటికే స్టూడెంట్ అయితే, ఎస్‌రాప్‌లో లాగిన్ అయ్యి యూపీఐ, నెట్ బ్యాంకింగ్ లేదా కార్డుతో ఫీజు కట్టొచ్చు. పేమెంట్ వివరాలు ఇక్కడ చెప్పకండి.',
      ['payment.methods'],[],'life');
  if (/nearest (?:railway|train|station)|which (?:railway |train )?station|ఎక్కడ (?:దిగాలి|దిగితే)|దగ్గర.*(?:రైల్వే|స్టేషన్)|(?:ఎంత దూరం|how far|distance).*(?:kazipet|warangal station|కాజీపేట)/.test(s) ||
      last==='stations' && /how far|from there|దూరం|ఎంత|అక్కడి నుంచి/.test(s)){
    const p=bundle.pages.find(p=>p.chapter===1 && /16 km from Kazipet.*29 km from Warangal/i.test(p.text));
    if(p) return fact('stations','Kazipet Junction is closer, about 16 kilometres from campus. Warangal station is about 29 kilometres away.',
      'కాజీపేట జంక్షన్ దగ్గరగా ఉంటుంది. అక్కడి నుంచి క్యాంపస్‌కి సుమారు 16 కిలోమీటర్లు. వరంగల్ స్టేషన్ నుంచి దాదాపు 29 కిలోమీటర్లు.',[],['visit'],'visit',citations([p]));
  }
  if (last==='incubator' && more.test(s) && !subjectShift.test(s))
    return fact(undefined,'You can also present a project at PRAGATHI. Student teams show judges what they built and explain how they tested it.',
      'ప్రగతి ప్రాజెక్ట్ ఎక్స్‌పోలో మీ టీమ్ తయారు చేసిన ప్రాజెక్ట్ చూపించి, ఎలా టెస్ట్ చేశారో జడ్జీలకు వివరించొచ్చు.',
      ['campus.projects'],['computing'],'course');
  if (why.test(s) && !/fee|placement|hostel|ఖర్చు|ఫీజు|ప్లేస్|హాస్టల్|(?:why|ఎందుకు).*(?:avoid|bad|low|worse)/.test(s) ||
      ['why','program','projects'].includes(last) && more.test(s) && !subjectShift.test(s)) {
    if (last==='program' && more.test(s)) return fact('projects',
      'Another reason is the Coding Club. You can try a hackathon or build a project with other students before applying for internships.',
      'ఇంకో విషయం, ఇక్కడ కోడింగ్ క్లబ్ ఉంది. మీ ఫ్రెండ్స్‌తో కలిసి ప్రాజెక్ట్ చేయొచ్చు, హ్యాకథాన్‌లో పాల్గొనొచ్చు.',[],['computing'],'course');
    if ((last==='projects'||last==='why') && more.test(s)) return fact('incubator',
      'If you’ve got an idea for a product, SRiX offers mentoring and space to build a prototype. You could ask to see it on a campus visit.',
      'మీకు ఏదైనా ప్రొడక్ట్ ఐడియా ఉంటే, ఎస్‌ఆర్‌ఐఎక్స్‌లో మెంటర్ల సహాయం తీసుకుని మోడల్ తయారు చేయొచ్చు. క్యాంపస్‌కి వచ్చినప్పుడు అది కూడా చూడండి.',
      ['infrastructure.srix_incubator'],['startup'],'startup');
    if (branch==='CSE') return fact('program',
      'If you want to build software, SRU’s CSE course pairs programming and databases with labs and projects. You can choose regular CSE.',
      'సాఫ్ట్‌వేర్ తయారు చేయడం మీకు ఇష్టమైతే, ఇక్కడ సీఎస్‌ఈలో ప్రోగ్రామింగ్, డేటాబేస్‌లు నేర్చుకుని ల్యాబ్స్‌లో ప్రాజెక్టులు చేయొచ్చు. రెగ్యులర్ సీఎస్‌ఈ తీసుకోవచ్చు.',[],['computing'],'course');
    if (branch==='ECE') return fact('why',
      'If you like working with circuits, ECE connects electronics with communication systems. You can also explore chip design through VLSI.',
      'సర్క్యూట్స్ మీద ఆసక్తి ఉంటే ఈసీఈలో ఎలక్ట్రానిక్స్, కమ్యూనికేషన్ సిస్టమ్స్ నేర్చుకోవచ్చు. చిప్ డిజైన్‌కి వీఎల్‌ఎస్‌ఐ కూడా ఉంది.',[],['btech','special'],'course');
    if(!branch && !asked) return fact('why',
      'One reason to consider SRU is the chance to build things while you study. You can work on practical projects and take an idea to SRiX for mentoring. Which course are you considering?',
      'ఇక్కడ చదువుతూనే ప్రాజెక్టులు చేసే అవకాశం ఉంటుంది. మీ సొంత ఐడియా ఉంటే ఎస్‌ఆర్‌ఐఎక్స్‌లో మెంటర్ల సహాయం తీసుకోవచ్చు. మీరు ఏ కోర్సు అనుకుంటున్నారు?',
      ['campus.projects','infrastructure.srix_incubator'],['startup'],'about',
      [{title:'SRU overview · Dec 2026',href:'https://github.com/'+bundle.repo+'/blob/'+bundle.revision+'/'+bundle.reference.overview}]);
  }
  const wantsAid=/concession|scholarship|discount|fee waiver|రాయితీ|స్కాలర్|కన్సెషన్/.test(s);
  if(wantsAid && /(?:sister|brother|sibling|అన్నయ్య|అక్క |తమ్ముడు|చెల్లి)/.test(s) && !/parent|father|mother|orphan/.test(s))
    return fact('concessions','If your sibling is currently enrolled at SRU, you can ask for the sibling concession. Admissions needs to verify the supporting documents.',
      'మీ అన్న, తమ్ముడు, అక్క లేదా చెల్లి ప్రస్తుతం ఎస్ఆర్‌యూలో చదువుతుంటే సిబ్లింగ్ రాయితీ గురించి అడగొచ్చు. అడ్మిషన్స్ టీమ్ పత్రాలు చూసి నిర్ధారిస్తారు.',
      ['concession.alumni'],['aid'],'concessions');
  if((wantsAid||last==='concessions') && /combin|two (?:at|together)|how many|both|కలిపి|రెండూ|ఎన్ని రాయితీ/.test(s) &&
      !/merit|scholarship|మెరిట్|స్కాలర్/.test(s))
    return fact('concessions','For an undergraduate degree or MBA, SRU allows up to two concessions, subject to the second-concession limit. Other postgraduate programmes allow one. Have Admissions check your combination.',
      'డిగ్రీ లేదా ఎంబీఏకి షరతుల ప్రకారం రెండు రాయితీల వరకు కలుపుకోవచ్చు. మిగతా పీజీ కోర్సులకి ఒకటే. మీకు ఏవి వర్తిస్తాయో అడ్మిషన్స్‌లో అడగండి.',
      ['concession.conditions'],['aid'],'concessions');
  if(wantsAid && /(?:my |a |one |single )(?:mother|parent|father)|single parent|divorced|ఒక్కరే|ఒక్కరే ఉన్నారు/.test(s) &&
      /single parent|divorced|lost (?:my|one)|passed away|only one parent|ఒక్కరే/.test(s))
    return fact('concessions','There’s a concession for students with one living parent or divorced parents. Admissions can check which documents you need. You don’t have to share them here.',
      'తల్లిదండ్రుల్లో ఒకరే ఉన్నా, లేదా వారు విడాకులు తీసుకున్నా రాయితీకి దరఖాస్తు చేయొచ్చు. ఏ పత్రాలు కావాలో అడ్మిషన్స్ టీమ్ చెబుతారు. ఇక్కడ పంపాల్సిన అవసరం లేదు.',
      ['concession.single_parent'],['aid'],'concessions');
  if (/placement|ప్లేస్/.test(s) && !/fee|highest|average|package|salary|guarantee|how many|which|rate|percentage|company|compan[iy]|recruit|reviews?|సగటు|ప్యాకేజీ|ఎంత|గ్యారంటీ|కంపెనీ/.test(s) &&
      /^(?:(?:could|can) you )?(?:what about |tell me about |what are |how are |how is |i want to know about |మరి )?(?:the |sru )?(?:cse|ece|eee)?\s*(?:లో |కి )?(?:placements?|ప్లేస్‌?మెంట్స్?)(?: at sru| in (?:cse|ece|eee)| ఎలా ఉంటాయి| గురించి చెప్పు)?$/.test(s)){
    const id='employer.'+brochure.get(branch);
    const group=record(id);
    const names=group?.text.match(/examples include (.+?)(?:\. |$)/i)?.[1].split(', ');
    if (names?.length>=2 && id!=='employer.mba_bba')
      return fact('recruiters', 'For '+branch+', SRU lists recruiters like '+names[0]+' and '+names[1]+'. Your offer depends on the hiring process.',
        branch+'కి '+names[0]+', '+names[1]+' లాంటి కంపెనీలను ఎస్ఆర్‌యూ లిస్ట్ చేసింది. ఉద్యోగం రావడం ఇంటర్వ్యూ, సెలెక్షన్ మీద ఆధారపడి ఉంటుంది.',[id],[],'placement');
  }
  const follow=last==='recruiters' && /^(?:and |what about |how about |మరి |for )?(?:cse|ece|eee|mechanical|civil|mba|bba|agriculture)(?: కి|లో|కి)?$/.test(s);
  if ((recruiter.test(s) && /placement|campus|hire|recruit|come|which|what|cse|ece|sru|వస్తా|కంపెనీలు/.test(s) || follow) &&
      !/salary|average|highest|internship|company name|package|guarantee|only|speciali|this year|next year|ఎక్కువ|సగటు|గ్యారంటీ|ప్యాకేజీ/.test(s)) {
    if (asked && !brochure.has(asked)) return;
    const id='employer.'+brochure.get(branch);
    const row=record(id);
    const names=row?.text.match(/(?:examples? include|examples including) (.+?)(?:\. |$)/i)?.[1].split(', ').slice(0,3);
    if (names?.length===3) {
      const group=id==='employer.mba_bba'?'MBA and BBA together':branch;
      return fact('recruiters','For '+group+', SRU’s 2026–27 brochure lists '+names[0]+', '+names[1]+' and '+names[2]+'. These are examples. The companies visiting your batch may vary.',
        group+'కి 2026–27 బ్రోచర్‌లో '+names.join(', ')+' లాంటి కంపెనీలు ఉన్నాయి. మీ బ్యాచ్‌కి వచ్చే కంపెనీలు మారొచ్చు.',[id],[],'placement');
    }
  }
  const cues=queryInfo(raw).query;
  const outlet=/cafeteria|కెఫెటీరియా/.test(s)?'cafeteria':/kiosk|కియోస్క్/.test(s)?'kiosk':
    /canteen|క్యాంటీన్|కాంటీన్/.test(s)?'canteen':/mess\b|మెస్|hostel.*(?:meal|food|dining)|హాస్ట.*(?:ఫుడ్|తిండి|భోజన)/.test(s)?'meal':undefined;
  const priorFood=(lastMeal||['meal','canteen','cafeteria','kiosk'].includes(last)) && !subjectShift.test(s) &&
    (mealRequest||days.test(s)||/food|vegetarian|biryani|timing|cost|price|included|menu|outside|non veg|బిర్యాన|ధర|వంటలు/.test(cues) ||
      /^(?:and |what about |is (?:it|that) |do they |మరి |అక్కడ |ఎంత)/.test(s));
  const food=outlet || (mealRequest&&/hostel|హాస్ట/.test(s)?'meal':undefined) || (priorFood && !/library|curfew|admission|placement|transport|bus|classes|లైబ్రరీ|ప్లేస్/.test(cues)?(lastMeal?'meal':last):undefined);
  if (food && !/scholar|no money|can t afford|allerg|sick|డబ్బు|పైసలు|కట్టలే|అలర్జీ/.test(s)){
    const meal=food==='meal';
    const answer=(en,te,...ids)=>fact(food,en,te,ids,[],meal?'mess':'food');
    if (/mess.*canteen|canteen.*mess|మెస్.*క్యాంటీన్|క్యాంటీన్.*మెస్/.test(s))
      return answer('The mess serves hostel residents. The canteen is open to day scholars too, and you pay for what you order.',
        'మెస్ హాస్టల్‌లో ఉండేవాళ్ల కోసం. క్యాంటీన్‌లో డే స్కాలర్స్ కూడా తినొచ్చు. అక్కడ ఆర్డర్ చేసిన వాటికి వేరుగా చెల్లించాలి.','dining.difference','dining.price_mess');
    if (meal) {
      const which=mealRequest || (days.test(s)||timing.test(s)?lastMeal:undefined);
      if (mealTimes && which && !/menu|charge|fee|price|separate|cost|include|free|pay|skip|what (?:is|s) (?:for|served)|veg|egg|milk|dosa|మెనూ|ఫీజ|పాలు|ఛార్జ|ఏమి|ఏంటి|ఏం పెడతా/.test(s) &&
          (timing.test(s)||days.test(s)||/^(?:and |what about |do they serve |మరి )?(?:breakfast|dinner|lunch|snacks|టిఫిన్|డిన్నర్|లంచ్|స్నాక్స్)$/.test(s))){
        const [focus,,en,te]=which;
        return fact(focus,days.test(s)?en+' I can’t confirm a different schedule for that day.':en,
          days.test(s)?te+' ఆ రోజు టైమింగ్స్ మారుతాయో లేదో నాకు తెలియదు.':te,[],[],'mess',citations([mealTimes]));
      }
      if (/include|extra|separate|part of|pay|charge|cost|fee|how much|ధర|కలిస|కలిపి|వేరే|ఇంక్లూడ్|ఫీజ|కట్టాల|చార్జ/.test(s))
        return answer('The hostel fee includes four meals a day. If you order from the canteen, that’s separate.',
          'హాస్టల్ ఫీజులోనే రోజుకి నాలుగు పూటల భోజనం ఉంటుంది. క్యాంటీన్‌లో ఆర్డర్ చేస్తే దానికి వేరుగా కట్టాలి.','hostel.dining_and_rooms','dining.price_mess');
      if (days.test(s) && !timing.test(s)) return answer(
        'I don’t have a confirmed menu for that day. The mess offers both vegetarian and non-vegetarian meals.',
        'ఆ రోజు మెనూ నా దగ్గర లేదు. మెస్‌లో వెజ్, నాన్‌వెజ్ రెండూ ఉంటాయి.','hostel.mess_food');
      if (!timing.test(s) && !/rule|permission|complaint|late|cancel|policy|refund|waste|outside|order|international|day scholar|milk|egg|allergy|special|vegan|jain|chicken|బయట|ఆర్డర్|బిర్యానీ|biryan/.test(s) &&
          /how is|tell me about|how many meals|what (?:do|is|about|kind)|tast|good|veg|ఎలా|ఏమి|తిండి|మెస్ ఫుడ్|వెజ్|ఎన్ని/.test(s))
        return answer('The hostel fee covers four meals a day, with veg and non-veg options. If taste matters to you, I’d try the food on a visit.',
          'హాస్టల్ ఫీజులో రోజుకి నాలుగు పూటల భోజనం ఉంటుంది. వెజ్, నాన్‌వెజ్ రెండూ ఉంటాయి. రుచి ఎలా ఉందో క్యాంపస్‌కి వచ్చినప్పుడు ఒకసారి చూసేయండి.','dining.mess','dining.price_mess');
    } else if (food==='canteen') {
      if (/order|delivery|midnight|ఆర్డర్|డెలివరీ/.test(s))return answer(
        'Hostel residents can order from the canteen until midnight. I can’t confirm late-night delivery for day scholars.',
        'హాస్టల్‌లో ఉంటే రాత్రి పన్నెండు వరకు క్యాంటీన్ నుంచి ఆర్డర్ చేయొచ్చు. డే స్కాలర్స్‌కి ఆ సదుపాయం ఉందో తెలియదు.','outlets.order','outlets.order_day_scholar');
      if(price.test(s)&& !timing.test(s)) return answer('I don’t have the current canteen prices. The counter has the latest menu.',
        'క్యాంటీన్‌లో ఇప్పటి ధరలు నా దగ్గర లేవు. కౌంటర్‌లో తాజా మెనూ చూడండి.','campus.canteen_menu');
      if(timing.test(s)) return answer('I can’t confirm the canteen counter’s hours. The central cafeteria is a separate place, with listed hours of 8:30 AM to 6 PM.',
        'క్యాంటీన్ కౌంటర్ టైమింగ్స్ నిర్ధారించలేదు. సెంట్రల్ కెఫెటీరియా వేరు, అది ఉదయం ఎనిమిదిన్నర నుంచి సాయంత్రం ఆరు వరకు ఉంటుంది.','outlets.hours','campus.schedule');
      if (days.test(s)) return answer('I don’t have the menu for that day. The canteen normally offers both veg and non-veg dishes.',
        'ఆ రోజు మెనూ ఖచ్చితంగా తెలియదు. సాధారణంగా క్యాంటీన్‌లో వెజ్, నాన్‌వెజ్ రెండూ ఉంటాయి.','campus.canteen_menu');
      if(/biryan|biryani|బిర్యా|బిరియా/.test(s) && !/veg biryani|mutton|beef|వెజ్ బిర్యా/.test(s))
        return answer('Yes, Hyderabadi chicken dum biryani is on the canteen menu. Availability can change from day to day.',
          'అవును, క్యాంటీన్‌లో హైదరాబాద్ చికెన్ దమ్ బిర్యానీ ఉంటుంది. ఆ రోజు దొరుకుతుందో కౌంటర్‌లో అడగండి.','dining.biryani');
      if (/^(?:what about |how is |tell me about |మరి )?(?:the |sru )?(?:canteen|క్యాంటీన్)(?: food| ఫుడ్| ఎలా ఉంటుంది|లో)?$/.test(s))
        return answer('Day scholars and hostel students can both eat there. You’ll find meals, quick snacks and fresh juices.',
          'క్యాంటీన్‌లో డే స్కాలర్స్, హాస్టల్ వాళ్లు ఇద్దరూ తినొచ్చు. భోజనం, స్నాక్స్, ఫ్రెష్ జ్యూస్‌లు దొరుకుతాయి.','campus.canteen_menu','campus.canteen_people');
    } else if(timing.test(s) && !days.test(s)){
      return food==='cafeteria'?answer('The central cafeteria opens at 8:30 AM and closes at 6 PM.',
        'సెంట్రల్ కెఫెటీరియా ఉదయం ఎనిమిదిన్నర నుంచి సాయంత్రం ఆరు వరకు ఉంటుంది.','campus.schedule'):
        answer('The food kiosks are open from 9 AM to 7 PM.','ఫుడ్ కియోస్క్‌లు ఉదయం తొమ్మిది నుంచి సాయంత్రం ఏడు వరకు ఉంటాయి.','campus.schedule');
    }
  }
}
