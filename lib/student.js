import {selection} from './tuition.js';
import {references} from './university.js';
import {unclearInitials} from './admissions.js';

// These are self-contained questions, even during a pending name/marks prompt.
// Unknown questions go to Sarvam with their original wording and course context.
const programming=/\b(?:programming|coding|code|coder|python)\b|కోడింగ్|కోడింగు|ప్రోగ్రామింగ్|పైథాన్/;
const beginner=/\b(?:new to|beginner|start|weak|don.t know|do not know|no experience|never|scared|difficult|hard|worr\w*|bad at|zero|without|need to know|need to be good|need to be very good|how (?:do|can) i learn)\b|రాదు|తెలియదు|భయం|కష్టం|నేర్చుకో|మొదలు/;
const unsure=/confused|undecided|(?:don.t know|unsure|not sure) (?:which|what)|(?:help|guide) me (?:choose|decide)|which (?:course|branch) (?:is (?:right|best) for me|should i)|ఏం చదవాలో|ఏ (?:కోర్సు|బ్రాంచ్).{0,25}(?:తీసుకో|తెలియ|మంచి)|అయోమయ|కన్ఫ్యూజ్/;
const clubs=/\bclubs?\b|క్లబ్/;
const sports=/\b(?:sports|games|gym|football|basketball|cricket|badminton|tennis)\b|స్పోర్ట్స్|క్రీడ|క్రికెట్|బ్యాడ్మింటన్|జిమ్/;
const work=/placement|career|internship|salary|job\b|ప్లేస్|ఉద్యోగ|జాబ్|ఇంటర్న్/;
const worry=/parent|guarantee|promise|worried|sure about|assur|scared|భయం|గ్యారంటీ|పేరెంట్స్|తల్లిదండ్రు/;
const money=/\b(?:fees?|pay|tuition|charges?|scholar\w*|rent)\b|ఫీ[జస]|స్కాలర్/;
const learning=/\b(?:learn|teach|study|syllabus|curriculum|coding|maths|laptops?|software|internships?|placements?|skills?|career|faculty)\b|కోడింగ్|సబ్జెక్టు|నేర్పి|ఉద్యోగ|సాఫ్ట్‌వేర్|ల్యాప్‌టాప్/;
const prompts=/^(?:where|why|when|who|what|which|how|does|is|are|do |can |could |will |would |should |tell me about|please explain)|[?]|ఎలా|ఎందుకు|ఏంటి|ఎక్కడ|ఎప్పుడు|వచ్చా|ఉంటుందా|చెప్పగలరా|గురించి/;

export function studentTopic(s,previous,raw) {
  // A bare "A C" could mean an air-conditioned room during room selection.
  // Otherwise don't turn ambiguous letters into a name, course or consent.
  if (unclearInitials.test(s) && !['hostel','roomFee','separate'].includes(previous.topic))
    return previous.help==='unclear'?'rephrase':'unclear';
  if (/stop repeating|don.t repeat|why (?:are you|do you keep) (?:saying|asking|repeating)|i already told you$|గుర్తు ?పెట్టుకున్నా|మళ్ళీ మళ్ళీ|మళ్లీ మళ్లీ|అదే చెబుతున్నా|మళ్లీ అడగకు|మళ్ళీ అడగకు|రిపీట్ చేయకు/.test(s)) return 'stopRepeating';
  if (/^(?:(?:hello|hey|buddy|hi) )*(?:can you hear me|are you (?:still )?there|are you listening|can you listen)|వినిపిస్తుందా|వింటున్నావా|ఉన్నావా/.test(s)) return 'hearing';
  if (/not (?:listening|responding)|you (?:didn.t|don.t) understand|that.s not (?:what|my)|you.re repeating|సరిగ్గా విన|అర్థం చేసుకోలేదు/.test(s)) return 'repair';
  if (/^(?:can you help(?: me)?|i need (?:some )?help|help me|i have (?:a )?(?:doubt|question)|నాకు ఒక డౌట్|సహాయం చేస్తారా|నాకు హెల్ప్ కావాలి)$/.test(s)) return 'help';
  if (money.test(s)) return;
  if (previous.help==='software' && /^(?:yes|sure|please|అవును|సరే|చెప్పు|చెప్పండి)/.test(s)) return 'subjects';
  if (previous.help==='clubs' && programming.test(s)) return 'codingClub';
  if (clubs.test(s)) {
    if (/\b(?:join|sign up|register)\b|చేర|జాయిన్/.test(s)) return programming.test(s)?'joinCoding':'joinClub';
    if (programming.test(s)) return 'codingClub';
    if (/^(?:what clubs|which clubs|clubs$|tell me about clubs|ఏ క్లబ్|క్లబ్స్ ఏం)/.test(s)) return 'clubs';
    return 'open';
  }
  if (programming.test(s) && beginner.test(s) && !work.test(s) &&
      !/choose|compare|versus|which|laptop|what else|subject|curriculum|project|ఏది|కోర్సుల|ల్యాప్టాప్|సబ్జెక్ట్|ప్రాజెక్ట్/.test(s)) return 'coding';
  const mentioned=selection(s);
  const cse=mentioned?mentioned.course?.[0]==='CSE':previous.journey?.program?.course?.[0]==='CSE';
  if (cse && !/speciali[sz]|mandatory|compulsory|ఎంచుకో|అర్హత|semester|year|సెమిస్టర్/.test(s)) {
    if (/(?:what (?:will|would|do|can) (?:i|we|students) (?:learn|study)|what (?:else )?(?:do you|does sru) teach|what subjects|which subjects|curriculum|syllabus|ఏం (?:చదువు|నేర్పి)|ఏ సబ్జెక్ట్|సిలబస్)/.test(s)) return 'subjects';
    if (/practical|hands on|theory|ప్రాక్టికల్|ల్యాబ్|projects?\b/.test(s) && !/which|when|where|what project|ఎప్పుడు|ఏ ప్రాజెక్ట్/.test(s)) return 'practical';
  }
  if (unsure.test(s) || /worth (?:joining|studying)|why (?:should i )?(?:choose|join) sr|ఎందుకు (?:చేర|జాయిన్)/.test(s)) return 'interests';
  if (previous.help==='interests' && !/cse|ece|eee|btech|bba|mba/.test(s)) {
    if (programming.test(s) || /software|computers?|సాఫ్ట్|కంప్యూటర్/.test(s)) return 'software';
    if (/hardware|circuit|electronics|హార్డ్‌వేర్|ఎలక్ట్రానిక్స్/.test(s)) return 'circuits';
  }
  if (work.test(s) && worry.test(s)) return 'prospects';
  if (work.test(s) || /(?:can|will|could) i earn|how much (?:can i earn|salary)|జీతం|ప్యాకేజీ/.test(s)) return 'open';
  if (sports.test(s) && !/timing|hours|schedule|coach|tournament|when|ఎప్పుడు|టైం/.test(s)) return 'sports';
  if (/\b(?:part time|admission status|last date|deadline|refund|laptop|wifi|wi fi|library|campus life|auditorium|cafeteria|canteen|visiting hours)\b|లైబ్రరీ|క్యాంటీన్|వైఫై/.test(s)) return 'open';
  if (prompts.test(raw.toLowerCase()) && learning.test(s) &&
    !/what is (?:plain |regular )?cse|speciali[sz]|compulsory|mandatory|స్పెషలైజేషన్|intermediate|marks|ఇంటర్|అర్హత/.test(s)) return 'open';
}

export function studentReply(help,te) {
  const say=(en,telugu)=>te?telugu:en;
  const answer=(text,...ids)=>({text,sources:references(ids),publicPhrase:true});
  switch(help) {
    case 'unclear': return answer(say('I missed that. Could you say the full question?', 'సరిగ్గా వినిపించలేదు. మీ ప్రశ్న పూర్తిగా చెబుతారా?'));
    case 'rephrase': return answer(say('Could you try different words? You can also type here.', 'వేరే మాటల్లో చెబుతారా? కావాలంటే ఇక్కడ టైప్ చేయొచ్చు.'));
    case 'stopRepeating': return answer(say('Sorry for repeating myself. Go ahead, I’m listening.', 'క్షమించండి, మళ్లీ అడిగాను. చెప్పండి, వింటున్నాను.'));
    case 'help': return answer(say('Of course. Tell me what’s on your mind.', 'తప్పకుండా. మీకు ఏం తెలుసుకోవాలో చెప్పండి.'));
    case 'hearing': return answer(say('Yes, I can hear you. Go ahead.', 'అవును, వినిపిస్తోంది. చెప్పండి.'));
    case 'repair': return answer(say('Sorry, I missed your point. Which part should I go back to?', 'క్షమించండి, సరిగ్గా అర్థం చేసుకోలేదు. ఏ విషయం గురించి మళ్లీ చెప్పాలి?'));
    case 'coding': return answer(say('It’s fine to start from scratch. Try one small program, then bring your questions to a Coding Club practice session.',
      'కోడింగ్ రాకపోయినా మొదటి నుంచి నేర్చుకోవచ్చు. ఒక చిన్న ప్రోగ్రామ్ రాసి చూడండి. డౌట్స్ ఉంటే కోడింగ్ క్లబ్ ప్రాక్టీస్ సెషన్‌లో అడగొచ్చు.'),'computing');
    case 'interests': return answer(say('Let’s start with what you enjoy. Do you like building software, working with electronics, or something else?',
      'ముందు మీకు ఏం చేయడం ఇష్టమో చెప్పండి. సాఫ్ట్‌వేర్ తయారు చేయడమా, ఎలక్ట్రానిక్స్‌తో పని చేయడమా, లేక మరేదైనా?'));
    case 'software': return answer(say('CSE is worth exploring if you enjoy writing software. You can choose regular CSE. Would you like to hear what you’d study?',
      'సాఫ్ట్‌వేర్ మీద ఆసక్తి ఉంటే రెగ్యులర్ సీఎస్‌ఈ చూడొచ్చు. అందులో ఏం నేర్చుకుంటారో చెప్పనా?'),'btech');
    case 'circuits': return answer(say('ECE covers electronics and communication. It’s worth exploring if you like circuits and hardware.',
      'సర్క్యూట్లు, హార్డ్‌వేర్ మీద ఆసక్తి ఉంటే ఈసీఈ చూడొచ్చు. అందులో ఎలక్ట్రానిక్స్, కమ్యూనికేషన్ గురించి నేర్చుకుంటారు.'),'btech');
    case 'subjects': return answer(say('In CSE, you’ll learn programming and computing fundamentals like algorithms and databases, then practise them in labs and projects.',
      'సీఎస్‌ఈలో ప్రోగ్రామింగ్, అల్గారిథమ్స్, డేటాబేస్‌లు నేర్చుకుంటారు. ల్యాబ్స్‌లో, ప్రాజెక్టుల్లో వాటిని వాడతారు.'),'computing');
    case 'practical': return answer(say('CSE includes lab work, projects and internships. For example, you could practise database design by building a library app.',
      'సీఎస్‌ఈలో ల్యాబ్స్, ప్రాజెక్టులు, ఇంటర్న్‌షిప్స్ ఉంటాయి. ఉదాహరణకి లైబ్రరీ యాప్ తయారు చేస్తూ డేటాబేస్ డిజైన్ ప్రాక్టీస్ చేయొచ్చు.'),'computing');
    case 'joinCoding': return answer(say('Open the CSE link here and look for Coding Club under Explore Our Clubs. Ask the coordinator about the next workshop.',
      'ఇక్కడ సీఎస్‌ఈ లింక్ తెరిచి క్లబ్స్‌లో కోడింగ్ క్లబ్ చూడండి. తర్వాతి వర్క్‌షాప్ గురించి కోఆర్డినేటర్‌ని అడగండి.'),'computing');
    case 'prospects': return answer(say('It’s fair to ask about jobs. A placement isn’t guaranteed. Ask for the latest branch-wise placement rate and median salary before deciding.',
      'ఉద్యోగం గురించి ఆలోచించడం సహజం. ప్లేస్‌మెంట్‌కి హామీ ఉండదు. మీ బ్రాంచ్‌లో ఎంతమందికి ఉద్యోగాలు వచ్చాయో, మధ్యస్థ జీతం ఎంతో అడగండి.'),'apply');
    case 'clubs': return answer(say('You’ll find coding, startup, arts and sports clubs. What do you enjoy?', 'కోడింగ్, స్టార్టప్, ఆర్ట్స్, స్పోర్ట్స్ క్లబ్‌లు ఉన్నాయి. మీకు ఏది ఇష్టం?'),'clubs');
    case 'codingClub': return answer(say('SRU lists the Google Developers Club. Ask the club coordinator about beginner activities.', 'ఎస్ఆర్‌యూలో గూగుల్ డెవలపర్స్ క్లబ్ ఉంది. కొత్తగా నేర్చుకునేవాళ్ల కోసం ఏ కార్యక్రమాలు ఉన్నాయో కోఆర్డినేటర్‌ని అడగండి.'),'clubs');
    case 'joinClub': return answer(say('Check the campus life page and ask the club coordinator how to join. I don’t have a verified signup date.',
      'క్యాంపస్ లైఫ్ పేజీలో క్లబ్ వివరాలు చూడండి. ఎలా చేరాలో క్లబ్ కోఆర్డినేటర్‌ని అడగండి.'),'clubs');
    case 'sports': return answer(say('The campus has a gym and facilities for cricket, football, tennis, basketball and badminton.',
      'క్యాంపస్‌లో జిమ్ ఉంది. క్రికెట్, ఫుట్‌బాల్, టెన్నిస్, బాస్కెట్‌బాల్, బ్యాడ్మింటన్ ఆడొచ్చు.'),'sports');
    default: return null;
  }
}
