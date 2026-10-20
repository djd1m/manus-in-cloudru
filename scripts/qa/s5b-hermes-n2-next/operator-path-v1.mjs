import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const CHECKOUT=fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'));
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const outside=(root,candidate)=>{
  const relative=path.relative(root,candidate);
  return relative==='..'||relative.startsWith(`..${path.sep}`)||path.isAbsolute(relative);
};

// macOS exposes /tmp and /var through fixed system aliases. No other
// symlink in an operator path is admitted, including one below those prefixes.
export function expectedOperatorCanonical(lexical,tmpCanonical,varCanonical='/var') {
  if(typeof lexical!=='string'||!path.isAbsolute(lexical)||
     path.resolve(lexical)!==lexical||lexical.includes('\0')||
     !['/tmp','/private/tmp'].includes(tmpCanonical)||
     !['/var','/private/var'].includes(varCanonical))deny('OperatorPathShape');
  return lexical==='/tmp'?tmpCanonical:
    lexical.startsWith('/tmp/')?tmpCanonical+lexical.slice('/tmp'.length):
    lexical==='/var'?varCanonical:
    lexical.startsWith('/var/')?varCanonical+lexical.slice('/var'.length):lexical;
}

export function canonicalOperatorPath(lexical,{outsideCheckout=false}={}) {
  if(fs.lstatSync('/tmp').uid!==0||fs.lstatSync('/var').uid!==0)
    deny('OperatorSystemAliasIdentity');
  const expected=expectedOperatorCanonical(lexical,fs.realpathSync('/tmp'),fs.realpathSync('/var'));
  const canonical=fs.realpathSync(lexical);
  if(canonical!==expected||(outsideCheckout&&!outside(CHECKOUT,canonical)))
    deny('OperatorPathIdentity');
  return canonical;
}
