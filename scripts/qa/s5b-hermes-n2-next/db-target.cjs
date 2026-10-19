'use strict';
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
function parse(raw) {
  let url;
  try{url=new URL(raw);}catch{fail('DatabaseUrlInvalid');}
  if(!['postgresql:','postgres:'].includes(url.protocol)||url.hash)
    fail('DatabaseTargetMismatch');
  return url;
}
function validateQaDbUrl(raw) {
  const url=parse(raw);
  const schemas=url.searchParams.getAll('schema');
  if(url.pathname!=='/manusru_e2e'||schemas.length!==1
    ||schemas[0]!=='s5a_liveqa_20261015')fail('QaDatabaseTargetMismatch');
  return{databaseName:'manusru_e2e',schema:'s5a_liveqa_20261015',explicitSchema:true};
}
function validateMainDbUrl(raw,expectedName,expectedSchema) {
  if(expectedName!=='manusru'||expectedSchema!=='public')
    fail('MainDatabaseExpectationUnbound');
  const url=parse(raw);
  const schemas=url.searchParams.getAll('schema');
  if(url.pathname!=='/manusru'||schemas.length>1
    ||(schemas[0]??'public')!=='public')fail('MainDatabaseTargetMismatch');
  return{databaseName:'manusru',schema:'public',explicitSchema:schemas.length===1};
}
module.exports={validateQaDbUrl,validateMainDbUrl};
