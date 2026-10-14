// Planning evidence helper; no application mutation. Installed core, actual workspace SOURCE.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { exportedNamesIn, decideNameCheck } from '/opt/homebrew/lib/node_modules/@dzhechkov/harness-cli/node_modules/@dzhechkov/harness-core/dist/name-check.js';
const root = '/Users/dpzhechkov/Documents/cloudru-manus';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const files = [...new Set(git('ls-files','--cached','--others','--exclude-standard').split('\n'))].filter(p => /^(apps|packages|e2e|scripts)\//.test(p) && /\.(ts|tsx|js|mjs|cjs)$/.test(p) && !/(\/dist\/|\.next|next-env\.d\.ts$|node_modules|\.d\.ts$)/.test(p) && existsSync(root+'/'+p)).sort();
const modules = new Map(), exports = new Map(), packages = new Set(), hash = createHash('sha256');
const sourceFiles = files.map(path => {
 const bytes=readFileSync(root+'/'+path), text=bytes.toString('utf8');
 modules.set(basename(path).replace(/\.(ts|tsx|js|mjs|cjs)$/,''),path);
 for (const n of exportedNamesIn(text)) if (!exports.has(n) || exports.get(n).endsWith('/index.ts')) exports.set(n,path);
 packages.add(path.split('/').slice(0,2).join('/'));hash.update(path+'\0').update(bytes).update('\0');
 return {path,sha256:createHash('sha256').update(bytes).digest('hex')};
});
const newModules=['web-capability-contracts','web-policy','web-budget','tinyfish-provider','web-capability','mcp-relay','web-mcp-server','build-web-mcp-asset'];
const newExports=['WebToolInputSchema','WebToolResultSchema','TaskWebBindingSchema','TaskWebBinding','WebCapabilityPolicy','loadWebCapabilityPolicy','reserveWebRequest','settleWebRequest','reconcileWebRequests','createTinyFishProvider','createTaskWebCapability','getWebAvailability','WebRelayHandle','SandboxBackgroundHandle','startTaskMcpRelay','webMcpAssetBytes','webMcpAssetDigest'];
const plannedTargets=readFileSync(root+'/features/mcp-web-access/06_implementation_plan.md','utf8').split('EXPECTED_CODE_TARGETS:')[1].trim().split('\n').map(x=>x.replace(/^- /,''));
for (const path of plannedTargets) if (/\.(ts|tsx|js|mjs|cjs)$/.test(path) && !existsSync(root+'/'+path)) { const name=basename(path).replace(/\.(ts|tsx|js|mjs|cjs)$/,''); if(!newModules.includes(name)) newModules.push(name); }
const queries=[...newModules.map(name=>({kind:'module',name})),...newExports.map(name=>({kind:'export',name}))];
const decision=decideNameCheck(queries,{commands:new Set(),modules,exports,scanFailed:false,scanned:{packages:packages.size,files:files.length,exports:exports.size,commands:0}});
const prisma=readFileSync(root+'/packages/db/prisma/schema.prisma','utf8');
const models=['WebProviderAccountPolicy','WebRequestReceipt'].map(name=>({name,free:!new RegExp('\\b(?:model|enum)\\s+'+name+'\\b').test(prisma)}));
const report={sourceHead:git('rev-parse','HEAD'),productReference:'74f3f1536807d46d9f6daa5d1a6d16acdb183986',workingTree:'Integrated S4b changes may be uncommitted: fingerprint covers actual on-disk source including untracked files, not HEAD alone.',method:'Installed harness-core exportedNamesIn/decideNameCheck applied to actual apps/packages/e2e/scripts source census; native CLI NOT ESTABLISHED retained separately. Not native CLI PASS. No commands introduced.',files:files.length,exports:exports.size,sourceFingerprint:hash.digest('hex'),prismaSha256:createHash('sha256').update(prisma).digest('hex'),decision,models,sourceFiles,limits:'Re-export aliases and future coder-added names remain build/final-census responsibility; no product acceptance inferred.'};
writeFileSync(root+'/features/mcp-web-access/evidence/k1-source-census.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sourceHead:report.sourceHead,files:report.files,exports:report.exports,sourceFingerprint:report.sourceFingerprint,decision,models},null,2));
process.exit(decision.exit || (models.every(x=>x.free)?0:1));
