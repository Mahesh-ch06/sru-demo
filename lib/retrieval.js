import bundle from './handbook.generated.json' with {type:'json'};

// The English handbook is indexed once per worker. Expand spoken Telugu,
// common transliterations and campus acronyms into the same search terms.
const vocabulary=[
  ['library',/library|reading hall|borrow (?:a )?books?|librar[yi]|books? issue|లైబ్రరీ|లైబ్రరి|గ్రంథాలయ|రీడింగ్ హాల్|పుస్తక/],
  ['hours timing',/timing|when|what time|open\b|opening|close[ds]?|hours|eppudu|enni gant|time enti|టైమ|ఎప్పుడు|ఎప్పటి|గంట|తెరుస్త|మూసి|వరకు/],
  ['weekend sunday',/weekend|sunday|వీకెండ్|వారాంత|ఆదివార|a+divaa?r|a+diwaa?r/],
  ['weekend saturday',/saturday|శనివార|sanivar|shanivar/],
  ['weekday',/weekdays?|monday|tuesday|wednesday|thursday|friday|సోమవార|మంగళవార|బుధవార|గురువార|శుక్రవార/],
  ['books',/పుస్తక|బుక్స్|pustak/],
  ['attendance',/attend[ae]nce|attendans|అటెండ|హాజర/],
  ['condonation shortage',/condon|shortage|తక్కువ హాజ|హాజరు తక్కువ|కండోన|కాండోన/],
  ['exam examination',/పరీక్ష|ఎగ్జా|exam/],
  ['supplementary backlog',/backlogs?|supplementary|suppl[yie]|బ్యాక్‌లాగ్|బ్యాక్లాగ్|సప్ల/],
  ['grade',/గ్రేడ్|జీపీఏ|sgpa|cgpa/],
  ['hostel',/hostels?|హాస్టల్|హాస్టల|హాస్టెల్|వసతి/],
  ['curfew in time',/curfew|in time|return by|return to the hostel|how late|gate clos|రాత్రి|లోపలికి|తిరిగి రావ|కర్ఫ్యూ|రావాలి.*హాస్ట|ratri|in ?time/],
  ['first year',/first year|1st year|freshers?|మొదటి ఏడాది|ఫస్ట్ ఇయర్|మొదటి సంవత్స/],
  ['senior',/seniors?|second year|third year|సీనియర్|రెండో సంవత్స|రెండో ఏడాది/],
  ['mess dining',/mess\b|dining|మెస్|భోజన/],
  ['food',/food|ఫుడ్|తిండి|ఆహార|భోజన/],
  ['canteen cafeteria',/canteen|cafeteria|క్యాంటీన్|కాంటీన్|కెఫెటీరియా/],
  ['vegetarian',/vegetarian|\bveg\b|వెజ్|శాకాహార/],
  ['transport bus',/\bbus(?:es)?\b|transport|బస్|బస్సు|ట్రాన్స్పోర్ట్|రవాణా/],
  ['campus vehicle',/bike|car parking|own vehicle|బైక్|బండి|పార్కింగ్/],
  ['class hours schedule',/class(?:es)? (?:time|timing|start|end|schedule|hours)|college timings?|క్లాసుల|క్లాసెస్|తరగతుల|కాలేజీ టైమ/],
  ['dress code uniform',/\bdress\b|uniform|jeans|డ్రెస్|యూనిఫాం|యూనిఫార్మ్/],
  ['internet wifi',/wifi|wi fi|internet|వై ఫై|వైఫై|ఇంటర్నెట్/],
  ['clubs',/club|క్లబ్/],
  ['photography clubs',/photograph|photopedia|ఫోటోగ్రఫీ|ఫోటోలు/],
  ['dance music clubs',/డాన్స్|డ్యాన్స్|సంగీత|danc(?:e|ing)|singing|music/],
  ['recruiting companies placement',/recruit|\bhir(?:e|es|ing)\b|companies|రిక్రూట్|కంపెనీ|కంపెనిల|కంపెనీల/],
  ['hostel visitors',/hostel.*visitor|visitor.*hostel|విజిటర్|తల్లిదండ్రు.*హాస్ట/],
  ['hot water',/hot water|వేడి నీళ్/],
  ['festival events',/fests?\b|festival|events?\b|ఫెస్ట్|ఈవెంట్|ఉత్సవ/],
  ['sparkrill',/spark ?r?ill|స్పార్క్/],
  ['lumina',/lumina|లూమినా|హాస్టల్ నైట్/],
  ['sports',/sports?|games|క్రీడ|స్పోర్ట్|ఆటలు/],
  ['discipline ragging',/ragging|ర్యాగింగ్|రాగింగ్/],
  ['wellness health',/health|medical (?:care|help)|clinic|doctor\b|dispensary|వైద్య|ఆరోగ్య|డాక్టర్/],
  ['labs laboratories',/\blabs?\b|laborator|ల్యాబ|ప్రయోగశాల/],
  ['research',/research|రీసెర్చ్|పరిశోధన/],
  ['srix incubation startup',/\bsrix|startup|start up|incubat|entrepreneur|స్టార్టప్|సొంత కంపెనీ/],
  ['placement',/placements?|job[s]?\b|recruit|package|salary|hire[ds]?|ప్లేస్|ఉద్యోగ|జాబ్|ప్యాకేజ|జీతం/],
  ['average',/average|avg\b|సగటు|యావరేజ్/],
  ['highest',/highest|maximum|హయ్యెస్ట్|అత్యధిక/],
  ['internship',/internship|ఇంటర్న్/],
  ['admission',/admission|application|అడ్మిష|దరఖాస్తు|ప్రవేశ/],
  ['eligibility',/eligib|qualify|అర్హత/],
  ['admission open deadline',/last date|admissions? open|deadline|చివరి తేదీ|అడ్మిష.*(?:ఓపెన్|స్టార్ట్)/],
  ['entrance',/entrance|eapcet|eamcet|\bjee\b|జేఈఈ|ఎంసెట్|ప్రవేశ పరీక్ష|ఎంట్రన్స్/],
  ['lateral entry ecet',/lateral|ecet|diploma|లేటరల్|లాటరల్|డిప్లొమా|ఈసెట్/],
  ['management quota',/management quota|మేనేజ్మెంట్ కోట/],
  ['admission refund',/refund|cancel admission|రిఫండ్|క్యాన్సిల్/],
  ['international iep',/\biep\b|study abroad|foreign|usa\b|international engineering|విదేశ|అమెరికా|ఐఈపీ/],
  ['international collaboration',/tie ups|collaborations?|partnerships?|భాగస్వామ్య/],
  ['faculty',/faculty|professor|teacher|ఫ్యాకల్టీ|ప్రొఫెసర్|అధ్యాపక/],
  ['phd doctoral',/ph ?d\b|doctorate|doctoral|పీహెచ్/],
  ['founder chairman',/who (?:started|established|founded)|founder|chairman|స్థాపించ|వ్యవస్థాపక|ఫౌండర్|చైర్మన్/],
  ['ranking',/rankings?|nirf|qs asia|ర్యాంకిం|ఎన్ఐఆర్/],
  ['accreditation',/accredit|naac|nba\b|icar\b|గుర్తింపు|న్యాక్/],
  ['concessions',/concessions?|sibling|waiver for|రాయితీ|రాయితి|కన్సెషన్/],
  ['sibling',/brother|sister|sibling|అన్నయ్య|తమ్ముడు|చెల్లి|అక్క/],
  ['alumni',/alumni|పూర్వ విద్యార్థి/],
  ['loan education',/loan|bank|విద్యా రుణ|లోన్|బ్యాంకు/],
  ['documents',/documents?|papers\b|డాక్యుమెంట్|పత్రాలు/],
  ['sraap',/sraap|student portal|స్టూడెంట్ పోర్టల్/],
  ['agriculture',/agriculture|వ్యవసాయ|అగ్రికల్చర్/],
  ['telangana',/తెలంగాణ/],['warangal',/వరంగల్/],['hanamkonda',/హనుమకొండ|హన్మకొండ/],['karimnagar',/కరీంనగర్/],
  ['cse computer science',/\bcse\b|సీఎస్ఈ|కంప్యూటర్ సైన్స్/],
  ['ece electronics',/\bece\b|ఈసీఈ|ఎలక్ట్రానిక్స్/]
];

const topics=[
  ['library',/library|reading hall|book borrowing|e resources|journals|opac/,[16]],
  ['attendance',/attendance|condonation|detention/,[7,2]],
  ['exam',/\bexam\b|supplementary|backlog|sgpa|cgpa|fast track|grading|academic regulations|revaluation|re registration|credit system/,[2,6]],
  ['phd',/phd|doctoral|fellowship/,[3,22],/^phd\./],
  ['curfew',/curfew|in time|biometric|roll call|gate closing/,[4],/^hostel\.curfew/],
  ['mess',/\bmess\b|hostel food|hostel dining/,[4,15],/^hostel\.(?:mess|international)/],
  ['food',/canteen|cafeteria|kiosk|food outlet|birya|vegetarian|\bfood\b(?! technology)/,[15,1],/^campus\.(?:food|canteen|schedule)/],
  ['hostel',/\bhostel|wardens?|dormitory|residential/,[4,15],/^hostel\./],
  ['bus',/\btransport\b|\bbus\b/,[1],/^campus\.transport/],
  ['classes',/class hours|class timings?|college timing|class schedule/,[1],/^campus\.schedule/],
  ['life',/dress code|uniform|parking|vehicle|internet|wifi|ragging|sraap|wellness|dispensary|counselling|college id|nss\b|ncc\b|campus life/,[1,4,15],/^campus\.everyday/],
  ['sports',/sports|cricket|badminton|gym\b|tennis|basketball/,[15,1],/^campus\.sports/],
  ['events',/clubs?\b|sparkrill|swagatham|lumina|navadhara|festival|events?|hackathon/,[19,15]],
  ['startup',/startup|srix|incubat|entrepreneur/,[21,13,12],/^infrastructure\.srix/],
  ['placement',/placement|salary|package|internship|cssp|cjac|recruit|offer letter policy/,[21,5,23],/^placements\./],
  ['faculty',/faculty|professor|heads? of|who teaches/,[12,22]],
  ['labs',/\blabs?\b|laboratories|research cent|maker space/,[13],/^infrastructure\.laborat/],
  ['research',/research|patent|publication/,[12,13],/^research\./],
  ['founder',/founder|chairman|chancellor|leadership|president|vice chancellor/,[20,11],/^about\.founder/],
  ['ranking',/rankings?|accreditation|nirf|qs asia|naac\b|nba\b|icar\b|ugc\b/,[20,11],/^rankings\./],
  ['pathways',/international|collaboration|abroad|\biep\b|3\+1|2\+2|american universities/,[17,22,12],/^international\./],
  ['concessions',/concessions?|special categor|sibling|alumni.*waiver/,[8],/^concession\./],
  ['loans',/loan|vidya ?la[kx]|epass|bank/,[18],/^finance\./],
  ['lateral',/lateral entry|ecet|diploma/,[9],/^admissions\.lateral/],
  ['admission',/admission|entrance|management quota|refund|eapcet|eamcet|apply|requirement/,[11,9],/^admissions\.(?:status|routes|management|refund|eligibility)/],
  ['course',/subjects?|syllabus|curriculum|semester courses|learn|cover in|taught|study in/,[6,22]],
  ['visit',/visit|tour|directions|campus gate/,[12]],
  ['about',/campus size|acres|history|about sr|why sr|university overview/,[14,10,11,12]]
];
const topicMap=new Map(topics.map(t=>[t[0],t]));
export const knownTopic=t=>topicMap.has(t)?t:undefined;
const stop=new Set('a an the and me my there your i please this if for to of with about is are can or some that those by at where be what when which how many does do you give show just tell much we us student students college university sru sr campus on in it has here our would need have available want also more cheppu cheppandi ela naku naaku undi gurinchi entha lo enti unnaya undha'.split(' '));
function fold(s) {
  return s.normalize('NFC').toLowerCase().replace(/[\u200c\u200d]/g,'')
    .replace(/\bc[ .-]*s[ .-]*e\b|స[ీి]\s*ఎస[్]?\s*[ఈఇ]/g,'cse')
    .replace(/\be[ .-]*c[ .-]*e\b|[ఈఇ]\s*స[ీి]\s*[ఈఇ]/g,'ece')
    .replace(/ph\.?\s*d\.?\b/g,'phd').replace(/[^\p{L}\p{M}\p{N}+]+/gu,' ').trim();
}
const stem=w=>w.length>4?w.replace(/ies$/,'y').replace(/s$/,''):w;
const tokens=s=>fold(s).split(' ').filter(w=>w.length>1&&!stop.has(w)).map(stem);
const expand=s=>vocabulary.filter(([,re])=>re.test(s)).map(([v])=>v).join(' ');

export function queryInfo(raw,previous) {
  const phrase=fold(raw);
  const expanded=expand(phrase);
  const query=phrase+' '+expanded;
  let topic=topics.find(([,re])=>re.test(query))?.[0];
  if (topic==='hostel' && /in ?time|timing|what time.*(?:back|inside)|ఎప్పటిలోగా/.test(query) &&
      !/food|mess|visitor|laundry|water|breakfast|dinner|lunch|wifi|gym/.test(query)) topic='curfew';
  if (/hostel/.test(query) && /mess|food|dining/.test(query)) topic='mess';
  if (/\b(?:loan|bank|epass)\b|లోన్/.test(query) && topic==='admission') topic='loans';
  const follow=/^(?:are there|is there|how (?:do|can) i (?:get into|apply for|join) (?:it|that)|how does (?:it|that)|do they|what are (?:its|their)|అందుకు|వాళ్లు|దానిలో|దాని గురించి|and |but |what about|how about|what if|how many|then|why|what time|when|which ones?|any more|what else|and$|tell me more|is (?:it|that)|does it|can i|how late|repeat|speak|in english|in telugu|మరి|అయితే|మళ్లీ|ఇంకా|అది|అక్కడ|దానికి|అందులో|ఎంత|ఎన్ని|ఎప్పుడు|తెలుగులో|ఇంగ్లీష్ లో)/.test(phrase) ||
    /hours timing|senior|sunday|saturday|weekday/.test(expanded);
  if (previous==='attendance' && (!topic || topic==='exam') &&
      /(?:\d|[౦-౯])\s*(?:%|percent|శాతం)|^(\d{1,2}|100)$|condone|detained|exam eligibility|can i (?:sit|write|take).*exam|ఎగ్జా.*రాయ/.test(raw.toLowerCase())) topic=previous;
  // A follow-up can switch to a different concern. Don't carry over a
  // library or placement question into a new fee or scholarship request.
  const shift=/\b(?:fees?|charges?|pay|cost|scholarship|tuition|address|travel|branch|marks|name|course)\b|స్కాలర్|ఫీ[జస]|చెల్లిం|మార్కులు|అడ్రస్|పేరు/.test(phrase);
  if (!topic && follow && !shift) topic=knownTopic(previous);
  return {phrase,expanded,query,topic,follow};
}

// Weighted term frequency and inverse document frequency. Heading matches
// matter more than incidental mentions in a long list of facilities.
const frequency=new Map();
const entries=bundle.pages.map(p=>{
  const weights=new Map();
  for(const [s,weight] of [[p.text,1],[p.heading,3],[bundle.chapters[p.chapter]||'',.4]]) {
    for(const term of tokens(s)) weights.set(term,(weights.get(term)||0)+weight);
  }
  for(const term of weights.keys()) frequency.set(term,(frequency.get(term)||0)+1);
  return {p,weights,heading:new Set(tokens(p.heading)),len:weights.size};
});

const current=(p,today=new Date().toISOString().slice(0,10))=>(!p.until || today<=p.until) && (!p.from || today>=p.from);
export function retrieve(raw,{subject,selected,recent=[],extra='',today=new Date().toISOString().slice(0,10)}={}) {
  const q=queryInfo(raw+' '+extra,subject);
  if (!q.topic && subject==='placement' && /^(?:cse|ece|eee)$/.test(q.phrase)) q.topic=subject;
  const [, ,chapters=[],primary]=topicMap.get(q.topic)||[];
  const terms=new Map();
  function add(s,w){for(const t of tokens(s)) terms.set(t,Math.max(terms.get(t)||0,w));}
  add(q.phrase,1);add(q.expanded,.85);
  if (selected && ['course','placement','faculty','labs'].includes(q.topic)) add(selected,.55);
  if (q.follow && q.topic===subject && recent.length) {
    const old=fold(recent.at(-1).user);
    add(old,.32);add(expand(old),.26);
  }
  const ranked=[];
  for (const {p,weights,heading,len} of entries) {
    if (!current(p,today)) continue;
    // Only the scoped placement function can voice salary figures. Keep
    // salaries out of chat for unrelated questions such as online reviews.
    if (p.id==='placements.packages_and_averages' || p.chapter===23) continue;
    const faculty=p.chapter===24;
    let matches=0,score=0,person=0;
    for (const [term,w] of terms) {
      const tf=weights.get(term);
      if (!tf) continue;
      const idf=Math.log(1+(entries.length-frequency.get(term)+.5)/(frequency.get(term)+.5));
      score+=w*idf*tf*2.25/(tf+1.25*(.36+.64*len/64));
      if(w>=.75) matches++;
      if(faculty && w>=.75 && heading.has(term) && term.length>2) person++;
    }
    if (faculty && q.topic!=='faculty' && person<2) continue;
    const preferred=!!(primary && primary.test(p.id));
    const chapter=chapters.indexOf(p.chapter);
    if (!matches && !preferred && chapter<0) continue;
    if (preferred) score+=8;
    if (chapter>=0) score+=6-chapter;
    if (p.id && matches) score+=3;
    if(faculty) score+=person*8;
    if(q.topic==='mess' && /curfew|penalties|detention/.test(p.heading.toLowerCase())) continue;
    if(q.topic==='concessions' && p.id==='concession.conditions') score+=10;
    if(q.topic==='concessions' && p.id==='concession.alumni' && /sibling|alumni/.test(q.query)) score+=32;
    if(q.topic==='concessions' && p.id==='concession.single_parent' && /single parent|one parent|divorce/.test(q.query)) score+=27;
    if(q.topic==='concessions' && p.id==='concession.defence' && /defen[cs]e|army|police|crpf/.test(q.query)) score+=25;
    if(q.topic==='concessions' && p.id==='concession.non_local' && /outside telangana|other state|another state/.test(q.query)) score+=29;
    if(q.topic==='placement' && p.id?.startsWith('employer.') && /recruit|companies|hir|visiting/.test(q.query)) {
      const name=p.id.split('_').at(-1);
      const wanted=q.query+' '+(selected||'').toLowerCase();
      if(wanted.includes(name) || name==='bba' && /mba/.test(wanted)) score+=23;
      else if (p.id!=='employer.campus') continue;
    }
    if (q.topic==='placement' && /recruit|companies|hire|hiring/.test(q.query) && /recruiting companies/i.test(p.heading)) {
      score+=/cse/i.test(p.heading) ? (/cse|computer science/.test(q.query) || selected==='CSE'?32:-18) : 18;
    }
    if (q.topic==='hostel' && /wifi|internet|hot water|security|visitor|washing|laundry|gym|amenit/.test(q.query) && p.chapter===4 && /Accommodation/.test(p.heading)) score+=18;
    if (q.topic==='events' && /photograph|photopedia|dance|music/.test(q.query) && /Photopedia|Dance|Sangeetam/.test(p.text)) score+=24;
    if (q.topic==='admission' && /eligibility|qualify/.test(q.query) && p.id==='admissions.eligibility_and_guarantee_policy') score+=17;
    if(q.topic==='library' && /borrow|membership|lend|circulation/.test(q.query) && /Library membership|Library services/.test(p.heading)) score+=20;
    if(q.topic==='pathways' && /iep|\+|usa/.test(q.query) && (p.id==='international.iep'||p.chapter===17)) score+=13;
    if(q.topic==='library' && /sunday|saturday|weekday|time|hours/.test(q.query) && /timings/.test(p.heading)) score+=20;
    if (q.topic==='admission' && /entrance|eapcet|eamcet|direct|jee\b/.test(q.query) && p.id==='admissions.routes_and_entrance') score+=16;
    if (q.topic==='admission' && /last date|open|deadline|closing/.test(q.query) && p.id==='admissions.status') score+=18;
    if (q.topic==='curfew' && p.id==='hostel.curfew_and_timings') score+=20;
    if (q.topic==='attendance' && /Official Attendance/.test(p.heading)) score+=14;
    if (q.topic==='loans' && /documents/.test(q.query) && p.id==='finance.loan_documents') score+=16;
    if (q.topic==='founder' && /chancellor|president/.test(q.query) && /Leadership/.test(p.heading)) score+=20;
    if (score>3) ranked.push({p,score});
  }
  ranked.sort((a,b)=>b.score-a.score);
  const results=[];
  let length=0;
  for(const {p,score} of ranked) {
    if (['library','attendance','curfew','classes','loans'].includes(q.topic) &&
        !chapters.includes(p.chapter) && !primary?.test(p.id)) continue;
    if(results.length===5 || length>=3000) break;
    if (results.length>1 && score<ranked[0].score*.18) break;
    if (p.chapter===24 && results.filter(r=>r.chapter===24).length>=3) continue;
    if (p.chapter===24 && !/faculty|professor|teaches|teacher|\bdr\b/.test(q.query) && q.topic!=='faculty') continue;
    if (p.chapter===24 && !q.topic && !q.phrase.includes(fold(p.heading))) continue;
    results.push(p);length+=p.text.length;
  }
  return {topic:q.topic,results};
}

export function evidence(results) {
  return results.map((p,i)=>'[s'+i+'] '+(p.reported?'SRU reports. ':'')+
    (bundle.chapters[p.chapter]|| (p.chapter===24?'Faculty directory, Nov 2026':'SRU Buddy registry'))+
    ' / '+p.heading+' — '+p.text).join('\n');
}
export function citations(results,ids=[]) {
  const out=[];
  for (const i of (ids.length?ids:[0])) {
    const p=results[i];
    if(!p) continue;
    const href=p.chapter===24?p.source:'https://github.com/'+bundle.repo+'/blob/'+bundle.revision+'/'+p.source;
    const label=p.id?.startsWith('employer.btech_')||p.id?.startsWith('employer.mba_')||p.id?.startsWith('employer.bsc_')?'Recruiters · 2026–27':
      p.id?.startsWith('concession.')?'Concessions · 2027–28':
      p.id?.startsWith('dining.')?'SRU dining guide':p.id?.startsWith('outlets.')?'SRU canteen guide':
      p.id==='payment.methods'?'Student payments':p.chapter===24?'SRU faculty profile':'SRU Buddy facts';
    if (!out.some(v=>v.href===href)) out.push({href,title:bundle.chapters[p.chapter]||label});
  }
  return out.slice(0,3);
}

// A pending offer or name prompt must not capture an unrelated campus
// question. Exact amounts and consent stay with the deterministic calculator.
export function informationTurn(raw,previous) {
  const {phrase:s,query,topic,follow}=queryInfo(raw,previous.subject);
  const response=subject=>({topic:'information',subject,journey:previous.journey,
    group:subject==='curfew'?(/first year/.test(query)?'first':/senior/.test(query)?'senior':previous.group):undefined,
    figure:subject==='placement'?(/average/.test(query)?'average':/highest/.test(query)?'highest':previous.figure):undefined});
  if (previous.subject==='bus' && /^(?:are there|and |what about|price|charge|fare|how much|any |what is (?:the|its)|మరి|ఎంత|ఛార్జీ|చార్జీ)/.test(s) &&
      /fare|charge|cost|how much|price|ఛార్జీ|చార్జీ|ఎంత/.test(s) && !/tuition|hostel|course|admission|cse/.test(s)) return response('bus');
  if (previous.subject==='placement' && /^(?:is (?:that|it) (?:also )?for |and |what about |how about |మరి |అది )?(?:only )?(?:cse|ece|eee|సీఎస్ఈ|సిఎస్ఇ|ఈసీఈ)(?: కి|కి| లో|లో| branches?| too| also| students| కూడా)?$/.test(s) && !/only|మాత్రమే/.test(s)) return response('placement');
  if (previous.subject==='curfew' && /^(?:what about |and |మరి )?(?:for )?(?:first year|1st year|senior|freshers?|సీనియర్|ఫస్ట్ ఇయర్|మొదటి ఏడాది)/.test(s)) return response('curfew');
  if (!topic || /part time (?:job|work)|work while|job while|పార్ట్ టైమ్|పార్ట్ టైం/.test(s)) return;
  if (previous.journey?.step==='marks' && topic==='attendance' && !/attendance|condonation/.test(query)) return;
  if (previous.journey?.step==='marks' && /\d/.test(s) && /cgpa|gpa|rank|percentile/.test(s)) return;
  if (/^(?:yes|ok|no|అవును|వద్దు|సరే|call me|my name|నా పేరు)\b/.test(s) && s.split(' ').length<4) return;
  if (/can.t (?:pay|afford)|cannot (?:pay|afford)|no money|కట్టలే|డబ్బు|పైసలు/.test(s)) return;
  if (previous.subject===topic && follow && /^(?:are there|is there|how (?:do|can) i (?:get into|apply for|join) (?:it|that)|how does (?:it|that)|do they|what are (?:its|their)|అందుకు|వాళ్లు|దానిలో|దాని గురించి)/.test(s) &&
      !/fees?|scholar|ఫీ[జస]|స్కాలర్/.test(s)) return response(topic);
  if (previous.subject===topic && follow && /^(?:what about|how about|and |is (?:it|that)|when|what time|why|which ones|మరి|అయితే|అది|అందులో|ఇంకా|ఎన్ని|ఎప్పుడు|మళ్లీ|in telugu|in english|తెలుగులో)/.test(s) &&
      !/fees?|scholar|ఫీ[జస]|స్కాలర్/.test(s)) return response(topic);
  if (['library','curfew','mess','classes','life','food','attendance','exam','founder','ranking','research','startup','labs'].includes(topic) &&
      !/food tech|sports scholarship|(?:exam|library|mess) fee|ఎగ్జామ్ ఫీ|మెస్ ఫీ|(?:interest|join|want).*research programme/.test(s))
    return response(topic);
  if (topic==='hostel' && /hot water|laundry|washing|time|timing|hour|rule|safe|security|visitor|leave|overnight|restrict|allowed|laptop|wifi|facility|facilities|bed|gym|ragging|టైమ|సేఫ్|సెక్యూరి|రూల్|సౌకర్య|అనుమతి|బయట|తాళ|రాగింగ్/.test(query)) return response(topic);
  if (topic==='bus' && !/fee|how much|charge|cost|ఫీజు|ఫీస్|ఎంత/.test(s)) return response(topic);
  if (topic==='concessions' && !/can t|cannot|afford|how can i pay|no money|కట్టలే|లేవు/.test(s)) return response(topic);
  if (topic==='loans' && /documents|eligible|paper|offer letter|which bank|tie up|subsidy|ఏ బ్యాంక|అర్హత/.test(query)) return response(topic);
  if (topic==='admission' && /eligibility|deadline|entrance|eapcet|direct admission|admission (?:open|status)|open (?:now|yet)|admissions open|quota|refund|compulsory|ఎంసెట్|ముగుస్త|అడ్మిష.*(?:తేదీ|వరకు|ఎప్పు|ఓపెన్)/.test(query) &&
      !/merit|scholar|my application|application status|స్కాలర్/.test(s)) return response(topic);
  if (topic==='lateral' && !/fee|ఫీ/.test(s)) return response(topic);
  if (topic==='events' && /photography|dance music/.test(query)) return response(topic);
  if (topic==='events' && !/^(?:what clubs|which clubs|clubs$|tell me about clubs|ఏ క్లబ్|క్లబ్స్ ఏం)|coding club|join (?:a |the )?club|కోడింగ్ క్లబ్/.test(s)) return response(topic);
  if (topic==='placement' && !/guarantee|worr|assur|భయం|గ్యారంటీ|పేరెంట్స్/.test(s)) return response(topic);
  if (topic==='sports' && /when|coach|timings?|tournament|specific|team|time |ground|ఎప్పుడు|కోచ్/.test(s)) return response(topic);
  if (['pathways','phd','faculty'].includes(topic) && !/fee|pay|tuition|ఫీజు|ఫీస్|స్కాలర్/.test(s)) return response(topic);
  if (topic==='visit' && /plan|timing|campus visit|schedule|appointment|visit (?:the )?campus|open on/.test(s)) return response(topic);
}

// Salaries are especially easy to confuse across batches. Only give figures
// taken from the current, scoped SRU record, never a made-up branch average.
export function placementFigure(raw,te,prior) {
  const q=queryInfo(raw,prior.subject);
  const s=q.query;
  const follow=prior.subject==='placement' && /^(?:is |what about|how about|for |and |మరి|అది|cse|ece|సీఎస్ఈ)/.test(s);
  if (/reviews?|negative feedback|bad things|rumou?rs?|రీవ్యూ|రివ్యూ|నిజమేనా/.test(s)) return {
    text:te?'మీరు చూసిన రివ్యూలు నిజమో కాదో నేను చెప్పలేను. మీ బ్రాంచ్‌లో గత బ్యాచ్‌కి ఎన్ని ఉద్యోగాలు వచ్చాయో ప్లేస్‌మెంట్ టీమ్‌ని అడిగి, సీనియర్లతో కూడా మాట్లాడండి.':
      'I can’t verify those reviews. I’d ask the placement team how many students in your branch got offers last year, then talk to a few seniors.',
    sources:[],publicPhrase:true
  };
  const scoped=/\b(?:cse|ece|eee|a[i ]ml|mba|mca|civil|mechanical|agriculture|department|branch|median)\b|సీఎస్ఈ|ఈసీఈ|బ్రాంచ్/.test(s);
  const row=entries.find(({p})=>p.id==='placements.packages_and_averages')?.p;
  if (!row || !current(row)) return;
  const say=(en,telugu)=>te?telugu:en;
  const reply=text=>({text,sources:citations([row]),publicPhrase:true});
  const average=row.text.match(/₹([\d.]+[–-][\d.]+) LPA/)?.[1];
  const packages=[...row.text.matchAll(/₹([\d.]+) LPA in (\d{4}) \(([a-z]+), Batch (\d{4})\)/gi)];
  if (/training|who |what companies|median|recruiters|how many|eligib|internships|compare/.test(s)) return;
  if (average && (/average/.test(s)||follow && scoped && prior.figure==='average')) {
    if (/20\d\d/.test(s)) return;
    if (scoped && !/engineering overall/.test(s)) return reply(say(
      'I don’t have a verified average for that branch. SRU reports ₹'+average+' LPA across engineering as a whole.',
      'ఆ బ్రాంచ్ సగటు విడిగా నిర్ధారించలేదు. అన్ని ఇంజినీరింగ్ బ్రాంచ్‌ల సగటు '+average+' లక్షలని ఎస్ఆర్‌యూ చెబుతోంది.'));
    return reply(say('SRU reports an average of ₹'+average+' LPA across engineering branches. Individual offers vary.',
      'ఎస్ఆర్‌యూ ప్రకారం ఇంజినీరింగ్ బ్రాంచ్‌లన్నింటి సగటు ప్యాకేజీ '+average+' లక్షలు. ఒక్కొక్కరి ఆఫర్ వేరుగా ఉంటుంది.'));
  }
  if ((/highest|top package|biggest package/.test(s) || follow && scoped && prior.figure==='highest') && packages.length) {
    if (scoped) return reply(say('SRU lists the highest packages by year. I don’t have a verified figure for that branch.',
      'ఎస్ఆర్‌యూ ఏడాది వారీగా అత్యధిక ప్యాకేజీలు ఇచ్చింది. ఆ బ్రాంచ్‌కి విడిగా లెక్క నా దగ్గర లేదు.'));
    const year=s.match(/\b20\d\d\b/)?.[0];
    const batch=/batch|బ్యాచ్/.test(s);
    const item=year?packages.find(row=>row[batch?4:2]===year):packages.at(-1);
    if (!item) return reply(say('I don’t have a verified highest package for that year.', 'ఆ ఏడాదికి నిర్ధారించిన అత్యధిక ప్యాకేజీ నా దగ్గర లేదు.'));
    const [,amount,date,company,cohort]=item;
    return reply(say('SRU reports ₹'+amount+' LPA at '+company+' in '+date+' for the '+cohort+' batch, including the internship.',
      'ఎస్ఆర్‌యూ ప్రకారం '+date+'లో '+cohort+' బ్యాచ్‌కి '+company+' ఇచ్చిన అత్యధిక ప్యాకేజీ '+amount+' లక్షలు. ఇందులో ఇంటర్న్‌షిప్ కూడా ఉంది.'));
  }
}

// Read precise thresholds and opening hours from the underlying section.
// Personal circumstances and approvals cannot be inferred from a percentage.
const attendance=bundle.pages.find(p=>p.chapter===7 && /^Official Attendance Policy/.test(p.heading));
const hours=bundle.pages.find(p=>p.chapter===16 && /^Library timings/.test(p.heading));
const membership=bundle.pages.find(p=>p.chapter===16 && p.heading==='Library membership');
const transport=bundle.pages.find(p=>p.id==='campus.transport');
const rowsForClasses=bundle.pages.find(p=>p.id==='campus.schedule');
const curfew=bundle.pages.find(p=>p.id==='hostel.curfew_and_timings');
export function policyAnswer(raw,te,subject,group) {
  const say=(en,telugu)=>te?telugu:en;
  const reply=(text,page)=>({text,sources:citations([page]),publicPhrase:true});
  const s=raw.toLowerCase().replace(/[౦-౯]/g,c=>c.charCodeAt(0)-0xc66).trim();
  if(subject==='bus' && transport && current(transport) &&
      /are there any charges|how much|fare|charge|what time|pickup time|bus time|schedule|price|టైమ|ఎప్పుడు|ఎంత|ఛార్జీ|చార్జీ/.test(s) &&
      !/refund|cancel|return|stop|route|from | to |వాపసు|నుంచి|వెళ్ల/.test(s))
    return reply(say(/charge|fare|price|how much|ఎంత|చార్జీ|ఛార్జీ/.test(s)?
      'Yes, the bus is optional and costs extra. The transport team can confirm your route’s fare when you join.':
      'I don’t have the exact pickup time. The transport team confirms the stop and schedule when you join.',
      /charge|fare|price|how much|ఎంత|చార్జీ|ఛార్జీ/.test(s)?
      'బస్ కావాలంటే ఛార్జీ వేరుగా ఉంటుంది. మీ రూట్‌కి ఎంత అనేది ట్రాన్స్‌పోర్ట్ టీమ్ చెబుతారు.':
      'పికప్ టైమ్ నా దగ్గర లేదు. మీరు చేరేటప్పుడు ట్రాన్స్‌పోర్ట్ టీమ్ బస్ స్టాప్, టైమ్ చెబుతారు.'),transport);
  if (subject==='classes') {
    const row=rowsForClasses;
    if(row && current(row) && !/exam|hostel|library|break|holiday|lunch|late|evening|saturday|విరామ|శనివార/.test(s) &&
       /class|college|క్లాసు|కాలేజీ|క్లాసె/.test(s) && /9:00 AM to 5:00 PM Monday to Friday/.test(row.text))
      return reply(say('Regular classes run from 9 AM to 5 PM, Monday to Friday. Your own timetable depends on your course.',
        'సోమవారం నుంచి శుక్రవారం వరకు ఉదయం తొమ్మిది నుంచి సాయంత్రం ఐదు వరకు క్లాసులు ఉంటాయి. మీ టైమ్ టేబుల్ కోర్సుని బట్టి మారుతుంది.'),row);
  }
  if (subject==='curfew' && curfew && current(curfew) &&
      !/late|after|permission|break|punish|fine|biometric|attendance|security|outing|visitor|leave|అనుమతి|లేట్|ఆలస్య|ఫైన్/.test(s.replace(/^how late can /,''))) {
    const times=[...curfew.text.matchAll(/(\d:\d\d) PM/g)].map(m=>m[1]);
    if(times.length!==3) return;
    const [first,weekday,weekend]=times;
    if(group==='first') return reply(say(
      'First-year students need to be back in the hostel by '+first+' PM for biometric roll call.',
      'ఫస్ట్ ఇయర్ వాళ్లు రాత్రి '+first+' లోపు హాస్టల్‌కి వచ్చి బయోమెట్రిక్ ఇవ్వాలి.'),curfew);
    if(group==='senior') return reply(say(
      'For seniors, it’s '+weekday+' PM on weekdays and '+weekend+' PM on weekends.',
      'సీనియర్లు వారంలో రాత్రి '+weekday+' కల్లా, వీకెండ్‌లో '+weekend+' కల్లా హాస్టల్‌కి రావాలి.'),curfew);
    return reply(say(
      'First years need to be back by '+first+' PM. For seniors it’s '+weekday+' PM on weekdays and '+weekend+' PM on weekends.',
      'ఫస్ట్ ఇయర్ వాళ్లు రాత్రి '+first+' కల్లా రావాలి. సీనియర్లకి వారంలో '+weekday+' వరకు, వీకెండ్‌లో '+weekend+' వరకు టైమ్ ఉంటుంది.'),curfew);
  }
  if (subject==='attendance' && attendance) {
    const minimum=Number(attendance.text.match(/minimum of (\d+)%/)?.[1]);
    if (!minimum || /how many (?:more|classes)|miss|absent|calculate|medical|illness|procedure|hospital|certificate|application|fee|apply|పత్రా|సర్టిఫి|అప్లై|జ్వరం|అనారోగ్య|ఎన్ని క్లాసు/.test(s)) return;
    const values=[...s.matchAll(/\b(\d+(?:\.\d+)?)\s*(?:%|per ?cent|శాతం|attendance|హాజరు|అటెండ)/g)];
    const score=Number(values[0]?.[1]??s.match(/^(\d{1,3})(?:[?.!])?$/)?.[1]);
    if(values.length>1 || score>100 || /out of|\d\s*\/\s*\d/.test(s)) return;
    if(Number.isFinite(score)) {
      if (score<minimum) return reply(say(
        'That’s below the '+minimum+'% required in each course. You’d need approved condonation to take that exam. Ask your department if your case qualifies.',
        'ఒక్కో సబ్జెక్ట్‌కి కనీసం '+minimum+'% హాజరు కావాలి. అంతకంటే తక్కువైతే కండోనేషన్ ఆమోదం ఉంటేనే ఆ పరీక్ష రాయగలరు. మీకు అవకాశం ఉందో డిపార్ట్‌మెంట్‌లో అడగండి.'),attendance);
      return reply(say('That meets the '+minimum+'% attendance requirement for that course. Check each subject separately.',
        'ఆ సబ్జెక్ట్‌కి కావాల్సిన '+minimum+'% హాజరు మీకు ఉంది. మిగతా సబ్జెక్టులు కూడా విడిగా చూసుకోండి.'),attendance);
    }
    if (/minimum|mandatory|how much|require|compulsory|rule|percentage|ఎంత|కనీస|తప్పనిసరి|entha/.test(s) &&
        !/condon|short|detain|below|less|waiver|కండోన|తక్కువ/.test(s)) return reply(say(
      'You need at least '+minimum+'% attendance in each course. An overall average alone won’t tell you if you meet it.',
      'ఒక్కో సబ్జెక్ట్‌లో కనీసం '+minimum+'% హాజరు ఉండాలి. మొత్తం అన్ని సబ్జెక్టుల సగటు ఒక్కటే సరిపోదు.'),attendance);
  }
  if (subject!=='library' || !hours) return;
  if (membership && /membership form is available at the circulation counter/.test(membership.text) &&
      /apply|how (?:do|can) i (?:get|join|become)|how to|membership form|కార్డు ఎలా|మెంబర్.*ఎలా|ఎలా.*మెంబర్/.test(s) &&
      /card|member|join|సభ్య|కార్డు|మెంబర్/.test(s) && !/lost|replace|borrow|online|duplicate/.test(s))
    return reply(say('Pick up a membership form at the library circulation counter. Members get a barcode ID card.',
      'లైబ్రరీ కౌంటర్‌లో మెంబర్‌షిప్ ఫామ్ తీసుకోండి. సభ్యులకు బార్‌కోడ్ ఉన్న ఐడీ కార్డు ఇస్తారు.'),membership);
  if (/borrow|return books|issue books|పుస్తక.*తీసుకో/.test(s) && /sunday|saturday|weekend|holiday|శనివార|ఆదివార|సెలవు/.test(s))
    return reply(say('The library lists weekend opening hours, but I can’t confirm when the lending counter is staffed. Please check with the library before going.',
      'వీకెండ్‌లో లైబ్రరీ తెరిచే ఉంటుంది. పుస్తకాలు ఇచ్చే కౌంటర్ ఏ టైమ్‌లో పనిచేస్తుందో వెళ్లేముందు లైబ్రరీలో అడగండి.'),hours);
  const {query}=queryInfo(s);
  if (!/hours|timing|sunday|saturday|weekday|holiday|weekend/.test(query) ||
      /issue|return|borrow|book|access|digital|exam|staff|lunch|today|tomorrow|yesterday|right now|ఈ రోజు|ఈరోజు|రేపు|ఇప్పుడు|పుస్తక|పరీక్ష|ఎగ్జా/.test(s)) return;
  const times=[...hours.text.matchAll(/(\d+):00 AM to (\d+):00 PM/g)].map(row=>row.slice(1));
  if(times.length!==3) return;
  const [[start,end],[satStart,satEnd],[hallStart,hallEnd]]=times;
  if(/reading hall|రీడింగ్ హాల్/.test(s)) return reply(say(
    'The reading hall is listed as open from '+hallStart+' AM to '+hallEnd+' PM.',
    'రీడింగ్ హాల్ ఉదయం '+hallStart+' నుంచి రాత్రి '+hallEnd+' వరకు తెరిచి ఉంటుంది.'),hours);
  if (/weekend|sunday|saturday|holiday|సెలవు/.test(query) && !/weekday/.test(query)) return reply(say(
    'The library’s usual weekend and holiday hours are '+satStart+' AM to '+satEnd+' PM. Some major holidays are exceptions.',
    'శని, ఆదివారాల్లో లైబ్రరీ ఉదయం '+satStart+' నుంచి సాయంత్రం '+satEnd+' వరకు తెరిచి ఉంటుంది. కొన్ని ముఖ్యమైన పండుగ రోజుల్లో సెలవు ఉంటుంది.'),hours);
  return reply(say('The library opens from '+start+' AM to '+end+' PM on weekdays, and '+satStart+' AM to '+satEnd+' PM on weekends.',
    'సోమవారం నుంచి శుక్రవారం వరకు లైబ్రరీ ఉదయం '+start+' నుంచి రాత్రి '+end+' వరకు తెరిచి ఉంటుంది. శని, ఆదివారాల్లో ఉదయం '+satStart+' నుంచి సాయంత్రం '+satEnd+' వరకు.'),hours);
}
