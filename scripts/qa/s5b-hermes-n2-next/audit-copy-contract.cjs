'use strict';
const fail = (name) => { throw Object.assign(new Error(name), { name }); };
function requireExactCopy(original, copied, label) {
  if (!Buffer.isBuffer(original) || !Buffer.isBuffer(copied)
    || original.length < 20 || original.length > 262144 || copied.length !== original.length
    || !copied.equals(original)) fail(label);
  return true;
}
module.exports = { requireExactCopy };
