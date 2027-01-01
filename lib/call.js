import {validFocus,validBranch} from './campus.js';
import {knownTopic} from './retrieval.js';
import {callerName} from './admissions.js';
import {recallCourse} from './tuition.js';

// State lives in one browser tab, for one call. Keep the slots needed for
// follow-ups even when the course was selected many minutes ago.
export function remember(state) {
  const j=state.journey || {};
  const pack=p=>p && {course:p.course?.[0],degree:p.degree,special:p.special};
  return {
    below:state.topic==='entry'?state.below===true:undefined,
    focus:validFocus(state.focus),aboutBranch:validBranch(state.aboutBranch),
    semester:state.semester,tuitionOnly:state.tuitionOnly,onlyAward:state.onlyAward,
    topic:state.topic,subject:knownTopic(state.subject),figure:state.figure,group:state.group,help:state.help, place:state.place, mode:state.mode, room:state.room,
    year:state.period?.year || state.quote?.period?.year, quote:!!state.quote,
    usedName:state.usedName, restated:state.restated, skippedRetry:state.skippedRetry,
    forFees:state.forFees, program:pack(state.program),
    journey:{step:j.step,name:j.name,requested:j.requested,retriedName:j.retriedName,
      score:j.score,rawMarks:j.rawMarks,board:j.board,stream:j.stream,program:pack(j.program)}
  };
}

export function restore(input) {
  const one=(value,values)=>values.includes(value)?value:undefined;
  const number=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max?v:undefined;
  const unpack=p=>{
    if (!p) return;
    const program=recallCourse(p.course,p.special);
    if (program) return program;
    const degree=one(p.degree,['btech','bsc','msc','mba','bba']);
    if (degree) return {degree,special:p.special===true};
  };
  const j=input.journey||{};
  const name=typeof j.name==='string' && j.name.length<=50 ? j.name && callerName(j.name,true):undefined;
  const program=recallCourse(j.program?.course,j.program?.special);
  const step=one(j.step,program?['name','offer','marks','result','declined','course']:['course']);
  const period={year:one(input.year,[1,2,3,4])||1};
  return {
    below:input.topic==='entry'?input.below===true:undefined,
    focus:validFocus(input.focus),aboutBranch:validBranch(input.aboutBranch),
    semester:one(input.semester,[1,2]),tuitionOnly:input.tuitionOnly===true,onlyAward:input.onlyAward===true,
    subject:knownTopic(input.subject),figure:one(input.figure,['average','highest']),group:one(input.group,['first','senior']),
    topic:one(input.topic,['detail','entry','information','guidance','support','hostel','separate','roomFee','busFee','bus','address','travel','fee','confirmBranch','course','join','well','apply','aid','campusHelp']),
    help:one(input.help,['cash','cashNext','cashScript','learning','collegeAid','plan','study','unclear','rephrase','stopRepeating','funding','offer','options','loans','contact','epass','instalments','interests','software','clubs','work','bank','counsel','pause','course','waiver','payment']),
    place:one(input.place,['warangal','delhi','hanamkonda','kazipet','hyderabad']),
    mode:one(input.mode,['train','flight']),
    room:{ac:one(input.room?.ac,[true,false]),size:one(input.room?.size,[1,2,3,4])},
    period,quote:input.quote===true?{period}:undefined,
    usedName:input.usedName===true,restated:input.restated===true,skippedRetry:input.skippedRetry===true,
    forFees:input.forFees===true,program:unpack(input.program),
    journey:{program,step,name,requested:j.requested===true,retriedName:j.retriedName===true,
      score:number(j.score,100),rawMarks:number(j.rawMarks,1000),
      board:one(j.board,['cbse','state_board']),stream:one(j.stream,['MPC','BiPC','other'])}
  };
}
