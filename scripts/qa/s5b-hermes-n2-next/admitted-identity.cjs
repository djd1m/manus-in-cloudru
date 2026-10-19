'use strict';
const {isDeepStrictEqual}=require('node:util');
function selectedHarnessMatches(material, selected) {
  return Boolean(material && selected && typeof selected.id==='string'
    && typeof selected.name==='string' && typeof selected.currentRevisionId==='string'
    && material.harnessId===selected.id
    && material.harnessRevisionId===selected.currentRevisionId
    && material.harnessName===selected.name);
}
async function resolveSelectedHarness(db,ownerId,selectedRevisionId) {
  if (!db?.harness?.findMany || typeof ownerId!=='string' || !ownerId
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(selectedRevisionId))
    throw Object.assign(new Error('ExactRuntimeHarnessSelectionRequired'),
      {name:'ExactRuntimeHarnessSelectionRequired'});
  const rows=await db.harness.findMany({where:{userId:ownerId,deletedAt:null,
    currentRevisionId:selectedRevisionId},select:{id:true,name:true,currentRevisionId:true}});
  if (rows.length!==1 || rows[0].name!=='Базовый'
    || rows[0].currentRevisionId!==selectedRevisionId)
    throw Object.assign(new Error('ExactRuntimeHarnessSelectionRequired'),
      {name:'ExactRuntimeHarnessSelectionRequired'});
  return rows[0];
}
function semanticAssetMatches(candidate, expected, RuntimeAssetSchema) {
  if (!candidate || !expected || !RuntimeAssetSchema?.parse) return false;
  try {
    return JSON.stringify(RuntimeAssetSchema.parse(candidate))
      === JSON.stringify(RuntimeAssetSchema.parse(expected))
      && isDeepStrictEqual(candidate,expected);
  } catch { return false; }
}
module.exports={selectedHarnessMatches,semanticAssetMatches,resolveSelectedHarness};
