'use strict';
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
function matchManagedResult(results,call,until,expectedTool) {
  if(!call||!Number.isSafeInteger(call.sequence)||typeof expectedTool!=='string'
    || call.data?.tool!==expectedTool)fail('ManagedCallIdentityMismatch');
  const upper=until?.sequence??Infinity;
  if(!(call.sequence<upper))fail('ManagedResultIntervalInvalid');
  const inWindow=results.filter((e)=>Number.isSafeInteger(e.sequence)
    && e.sequence>call.sequence && e.sequence<upper);
  const named=inWindow.filter((e)=>e.data?.tool===expectedTool);
  if(named.length===0)fail('ManagedResultMissing');
  if(named.length!==1)fail('ManagedResultAmbiguous');
  const result=named[0];
  const callId=call.data?.id;
  const resultId=result.data?.toolUseId;
  if(typeof callId==='string') {
    if(call.data?.unpaired===true||resultId!==callId||result.data?.unpaired===true)
      fail('ManagedResultIdMismatch');
    return{event:result,correlation:'native_id',interleavedForeignResults:inWindow.length-1};
  }
  if(callId!==null&&callId!==undefined)fail('ManagedCallIdInvalid');
  if(resultId!==null&&resultId!==undefined||call.data?.unpaired!==true
    || result.data?.unpaired!==true)fail('ManagedUnpairedResultMismatch');
  return{event:result,correlation:'unique_unpaired_order',interleavedForeignResults:inWindow.length-1};
}
module.exports={matchManagedResult};
