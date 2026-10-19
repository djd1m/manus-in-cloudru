'use strict';
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
function parseRows(output) {
  if(typeof output!=='string'||output.length>4_000_000)fail('ProcessListBound');
  return output.split('\n').filter(Boolean).map((line)=>{
    const m=/^\s*(\d+)\s+(\d+)\s+(\d+)\s*$/.exec(line);
    if(!m)fail('ProcessListShape');
    const [pid,ppid,pgid]=m.slice(1).map(Number);
    if(![pid,ppid,pgid].every(Number.isSafeInteger)||pid<=0||pgid<=0)fail('ProcessListShape');
    return{pid,ppid,pgid};
  });
}
// PPID can change when the startup parent or group leader exits. Persistent
// identity follows the accepted retained-QA PID/start-time protocol, plus PGID.
// Current ancestry is checked separately while the leader is live.
function member(row, started) {
  if(typeof started!=='string'||started.length<15||started.length>80||/[^A-Za-z0-9 :]/.test(started))
    fail('ProcessStartTimeShape');
  return {...row,started,lineSha256:sha(Buffer.from(
    `${row.pid}|${row.pgid}|${started}`))};
}
function fromRows(pgid, rows, startedFor, allowNoLeader=false) {
  if(!Number.isSafeInteger(pgid)||pgid<=1||!Array.isArray(rows)||rows.length>100000)
    fail('ProcessGroupInputInvalid');
  const selected=rows.filter((x)=>x.pgid===pgid);
  if(selected.length>100||new Set(selected.map((x)=>x.pid)).size!==selected.length)
    fail('ProcessGroupCardinality');
  const lookup=new Map(rows.map((x)=>[x.pid,x]));
  const leaderRow=selected.find((x)=>x.pid===pgid);
  if(!leaderRow && !allowNoLeader)fail('ProcessLeaderAbsent');
  if(leaderRow&&leaderRow.ppid===pgid)fail('ProcessLeaderSelfParent');
  if(leaderRow)for(const row of selected) {
    let current=row;let found=false;
    for(let depth=0;depth<20;depth++) {
      if(current.pid===pgid){found=true;break;}
      current=lookup.get(current.ppid);
      if(!current)break;
    }
    if(!found)fail('ProcessGroupForeignMember');
  }
  const members=selected.map((x)=>member(x,startedFor(x.pid))).sort((a,b)=>a.pid-b.pid);
  const leader=members.find((x)=>x.pid===pgid)??null;
  return{schema:'owned-process-group/1',pgid,leader,members};
}
function validateTransition(saved,current,{allowLeaderAbsent=false}={}) {
  if(saved?.schema!=='owned-process-group/1'||current?.schema!==saved.schema
    || current.pgid!==saved.pgid||!saved.leader||saved.leader.pid!==saved.pgid
    || !Array.isArray(saved.members)||!Array.isArray(current.members))fail('OwnedGroupSchemaMismatch');
  if(current.leader) {
    if(current.leader.started!==saved.leader.started
      || current.leader.lineSha256!==saved.leader.lineSha256)
      fail('OwnedLeaderIdentityChanged');
  } else if(!allowLeaderAbsent)fail('OwnedLeaderAbsent');
  const before=new Map(saved.members.map((x)=>[x.pid,x]));
  for(const row of current.members) {
    const old=before.get(row.pid);
    if(old&&(old.started!==row.started||old.lineSha256!==row.lineSha256))
      fail('OwnedMemberPidReused');
    if(!current.leader&&!old)fail('UnknownMemberAfterLeaderExit');
  }
  // Keep the original leader anchor even after an empty/dead-leader snapshot.
  return{schema:current.schema,pgid:current.pgid,leader:saved.leader,
    members:[...new Map([...saved.members,...current.members].map((x)=>[x.pid,x])).values()]
      .sort((a,b)=>a.pid-b.pid)};
}
function captureGroup(pgid,allowNoLeader=false) {
  const rows=parseRows(execFileSync('/bin/ps',['-axo','pid=,ppid=,pgid='],
    {encoding:'utf8',timeout:3000,maxBuffer:4_000_000}));
  const lookup=new Map(rows.map((x)=>[x.pid,x]));
  return fromRows(pgid,rows,(pid)=>{
    const started=execFileSync('/bin/ps',['-o','lstart=','-p',String(pid)],
      {encoding:'utf8',timeout:3000,maxBuffer:1000}).trim();
    const after=parseRows(execFileSync('/bin/ps',['-o','pid=,ppid=,pgid=','-p',String(pid)],
      {encoding:'utf8',timeout:3000,maxBuffer:1000}))[0];
    const before=lookup.get(pid);
    if(!after||!before||after.ppid!==before.ppid||after.pgid!==before.pgid)
      fail('ProcessIdentityChangedDuringRead');
    return started;
  },allowNoLeader);
}
module.exports={parseRows,fromRows,validateTransition,captureGroup};
