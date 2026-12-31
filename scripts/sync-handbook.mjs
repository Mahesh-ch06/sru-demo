// Read only the reviewed public documents at a fixed revision. Only public
// facts and limited professional faculty fields enter the voice index.
import {readFile,rename,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const revision='4930a0200fcff823b4894bac86d2d6d3172b1d9d';
const repo='Mahesh-ch06/University-AI';
const sources=[
  "backend/app/sru_agent/knowledge_base/20_rankings_achievements_and_founder_2025_26.md",
  "backend/app/sru_agent/knowledge_base/21_placement_brochure_2026_27.md",
  "backend/app/sru_agent/knowledge_base/22_academic_pathways.md",
  "backend/app/sru_agent/knowledge_base/23_engineering_average_dec2026.md",
  "backend/app/sru_agent/knowledge_base/verified_facts.json",
  "backend/data/handbook/01_campus_life_and_facilities.md",
  "backend/data/handbook/02_academic_regulations_and_examinations.md",
  "backend/data/handbook/03_phd_and_research_regulations.md",
  "backend/data/handbook/04_hostels_rules_and_discipline_code.md",
  "backend/data/handbook/05_career_and_placement_policy.md",
  "backend/data/handbook/06_curricula_and_course_structures.md",
  "backend/data/handbook/07_attendance_and_detention_policy.md",
  "backend/data/handbook/08_admissions_fees_scholarships_and_eligibility.md",
  "backend/data/handbook/09_verified_sru_facts.md",
  "backend/data/handbook/10_admissions_presentation_oct2026.md",
  "backend/data/handbook/11_official_website_facts_nov2026.md",
  "backend/data/handbook/12_strengths_faculty_and_visits_nov2026.md",
  "backend/data/handbook/13_laboratories_and_research_centers.md",
  "backend/data/handbook/14_university_overview_and_institutional_profile.md",
  "backend/data/handbook/15_events_clubs_and_student_life_nov2026.md",
  "backend/data/handbook/16_university_library_profile_2025_26.md",
  "backend/data/handbook/17_international_engineering_programme_iep_2026.md",
  "backend/data/handbook/18_education_loans_pm_vidyalaxmi.md",
  "backend/data/handbook/19_clubs_and_fests_details_dec2026.md",
  "backend/data/faculty_raw/sru_faculty_2026-11-17.json"
];
const output=fileURLToPath(new URL('../lib/handbook.generated.json',import.meta.url));
const buildId=createHash('sha256').update(await readFile(fileURLToPath(import.meta.url))).digest('hex');
const included = ['verified','university_reported'];
const chapters=[
  '', 'Campus services', 'Academic regulations R22 and R23', 'Research regulations', 'Hostel rules',
  'Placement policy', 'Curricula R22 and R23', 'Attendance and detention','Admissions 2027–28',
  'University facts','October 2026 presentation','University website snapshot','Faculty and visits',
  'Laboratories and research','University overview','Campus life and events','Library 2025–26',
  'International Engineering','Education loans','Clubs and festivals','Rankings and founder',
  'Placements 2026–27','Academic pathways','Engineering average'
];
const pages=[];
const privateLine=/\b(?:credential|confidential record|password|passcode|client[_ -]?secret|API[_ -]?key|login details|private key|aadhaar|student ID number)\b|(?:\d[ -]?){10,}|[\w.-]+@[\w.-]+/i;
const stripped=/\b(?:superseded|do not guess|not for publication|project owner|source material|by the owner|in the knowledge base|SRU Buddy owner|approved by the|unverified claim)\b/i;
const money=/₹|\b(?:rupees?|inr|rs\.?)\s*\d/i;
function clean(line){
  return line.replace(/[*_~]/g,'').replace(/https?:\/\/\S+/g,'').replace(/^[#\s|>-]+/,'').replace(/\s+/g,' ').trim();
}
function registry(doc,path){
  for(const fact of doc.facts){
    if (!included.includes(fact.verification_status)) continue;
    const key=fact.fact_id.slice(5);
    // Amounts are served only by the semester calculator and scoped salary answers.
    let text=fact.statement.split('SRU names the students:')[0];
    if (key==='international.iep') text=text.split('The 2026 IEP brochure')[0];
    if (key==='campus.transport') text=text.split('Transport queries')[0];
    if (key==='finance.loan_documents') text=text.split('SR University issues')[0];
    if (key==='finance.bank_loan_options') text=text.split('Examples of banks')[0]+' The university has no verified exclusive lending partner. Each bank decides eligibility.';
    if (key==='finance.pm_vidyalaxmi') text='The Government of India runs PM Vidyalaxmi through banks. Students admitted on merit at an eligible institution can apply through its portal. Verify eligibility, repayment and terms with the bank. SRU cannot sanction loans.';
    if (key==='phd.research') text=text.split(' and ₹')[0]+'.';
    if (key==='hostel.dining_and_rooms') text='Optional hostel rooms include AC doubles, triples and four-sharing. Non-AC rooms have three or four occupants.';
    if (key==='admissions.special_concessions_count') text='SRU lists 15 special concession categories, including siblings of current students, girl students, defence families, students from outside Telangana and sports achievers. Documentation and SRU verification are required.';
    if (key==='admissions.lateral_entry') text=text.split('Lateral entry students pay')[0];
    if (key==='leadership.placement_officers') text=text.replace(/, [\w.]+@[\w.]+/,'');
    if (key==='contact.helpline_numbers') text='SRU Admissions and fee enquiries use the admissions helpline. Campus visits have a planning helpline.';
    if (key==='phd.fellowships') text='SRU lists regular fellowships for full-time PhD scholars. Confirm eligibility and current support with the PhD office.';
    if (key==='phd.contacts') text='For doctoral enquiries use the PhD office. The postdoctoral fellowship office handles PDF enquiries.';
    if (key.startsWith('fees.') || key==='phd.fees') continue;
    if (key.startsWith('finance.') && money.test(text)) continue;
    if (privateLine.test(text) || (money.test(text) && key!=='placements.packages_and_averages')) continue;
    if (/^unverified/.test(key)) continue;
    pages.push({id:key,chapter:0,heading:key.replace(/[_.]/g,' '),text:clean(text),until:fact.valid_until,from:fact.valid_from,source:path,reported:fact.verification_status==='university_reported'});
  }
}
function markdown(contents,path) {
  const n=Number(path.split('/').pop().slice(0,2));
  const skip={1:[5,12,13],5:[2],8:[1,2,3,4,5,7],9:[3,4,5],10:[2,5],11:[6,8],12:[2],14:[5],17:[5]};
  let section='',sub='',block='',ignore=false;
  function flush(){
    if (block.length>15) pages.push({chapter:n,heading:[section,sub].filter(Boolean).join(' / ')||chapters[n],text:block,source:path});
    block='';
  }
  for (let line of contents.split(/\r?\n/)) {
    if (/^#{1,4} /.test(line)) {
      flush();
      if (line.startsWith('# ')) continue;
      const heading=clean(line).replace(/^\d+\.\s*/,'').replace(/ \(page \d+\)/g,'');
      if (line.startsWith('## ')) {
        section=heading;sub='';
        ignore=skip[n]?.includes(Number(line.match(/^## (\d+)\./)?.[1])) || stripped.test(section);
      } else sub=heading;
      continue;
    }
    // Keep the dated employer examples separate from older salary tables
    // and lists containing student names. These are historical offers only.
    if (n===10 && /^\* \*\*Highest packages/.test(line) && line.includes('Other CSE offers highlighted')) {
      const excerpt=clean(line).split('Other CSE offers highlighted for ')[1];
      const companies=[...excerpt.matchAll(/\d+(?:\.\d+)? LPA \(([^)]+)\)/g)].map(m=>m[1]);
      if(companies.length) pages.push({chapter:n,heading:'CSE past offers and recruiting companies',
        text:'SRU highlights past CSE offers for '+excerpt.split(':')[0]+' from '+[...new Set(companies.flatMap(x=>x.split(', ')))].join(', ')+'. This is historical, not a list of upcoming hiring drives.',source:path,reported:true});
    }
    if (n===11 && /^- Recruiters named on the website/.test(line))
      pages.push({chapter:n,heading:'Recruiting companies across SRU',text:clean(line)+' This is a university-wide list, not a commitment for any one branch.',source:path,reported:true});
    if (ignore || (!section && n!==23) || /^(?:>|---|Source:|Metadata|Document Status)/i.test(line)) continue;
    // An illustrative illness and score must never be attributed to the caller.
    if (n===7 && /71%|Hospitalization \/ Illness Hope|student is .*NOT automatically/i.test(line)) continue;
    if (privateLine.test(line)||stripped.test(line)||(n!==23 && /\b(?:batch|internship|placement|salary|package|lpa)\b/i.test(line) && /lpa|package|placement rate|placement percentage|average salary/i.test(line))) continue;
    if ((money.test(line) && n!==23) || /annual fee|tuition per (year|annum)|per annum|\/year|per year.*fee|lakh|crore/i.test(line)) continue;
    line=clean(line);
    if(!line || !/\p{L}/u.test(line)) continue;
    if (block && block.length+line.length>670) flush();
    if(line.length>1150) continue;
    block+=(block?' ':'')+line;
  }
  flush();
}
function faculty(doc) {
  const field=(row,key)=>row[doc.fields.indexOf(key)]||'';
  for(const row of doc.rows) {
    const link=field(row,'url');
    if (!/^https:\/\/sru\.edu\.in\/faculty\/[A-Za-z0-9_-]+\/?$/.test(link)) continue;
    const heading=clean(field(row,'name'));
    const text=['role','designation','school','department','research','subjects'].map(k=>clean(field(row,k))).filter(v=>v&&!privateLine.test(v)).join('. ').slice(0,400);
    if(heading && text && !privateLine.test(heading)) pages.push({chapter:24,heading,text,source:link});
  }
}
async function download(path) {
  const url='https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+path;
  for(let attempt=1;attempt<=3;attempt++){
    try {
      const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});
      if(!r.ok) throw Error('HTTP '+r.status);
      const data=await r.text();
      if(data.length<350||!/^(\s*#|\s*\{)/.test(data)) throw Error('invalid document');
      return data;
    } catch(e) {
      if(attempt===3) throw new Error('Could not refresh '+path+' ('+e.message+')');
      await new Promise(resolve=>setTimeout(resolve,350*attempt));
    }
  }
}
async function build() {
  if(!process.argv.includes('--refresh')){
    try {if(JSON.parse(await readFile(output,'utf8')).buildId===buildId) return;} catch {}
  }
  const inputs=new Map();
  const queue=sources.slice();
  await Promise.all(Array.from({length:5},async()=>{
    while(queue.length) {
      const path=queue.shift();
      inputs.set(path,await download(path));
    }
  }));
  for(const path of sources){
    const raw=inputs.get(path);
    if(path.endsWith('.md')) markdown(raw,path);
    else if(path.endsWith('verified_facts.json')) registry(JSON.parse(raw),path);
    else faculty(JSON.parse(raw));
  }
  const documents=new Set(pages.filter(p=>p.chapter>0&&p.chapter<24).map(p=>p.chapter));
  if(documents.size!==23 || pages.filter(p=>!p.chapter).length<40 || pages.filter(p=>p.chapter===24).length<250)
    throw Error('Incomplete SRU source set: '+[...documents].sort((a,b)=>a-b).join(','));
  const bundle=JSON.stringify({buildId,repo,revision,chapters,pages});
  await writeFile(output+'.tmp',bundle);
  await rename(output+'.tmp',output);
  console.log('Indexed '+pages.length+' entries across '+documents.size+' chapters, the facts registry and the public faculty directory.');
}
await build();
