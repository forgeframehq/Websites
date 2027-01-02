// Older-style packages. Depending on the build, their parts sit on the module itself or under `default`.
const find = (m, key) => { for (let i = 0; m && i < 3; i++, m = m.default) if (m[key]) return m; throw new Error('missing ' + key); };
export const gifenc = async () => find(await import('gifenc/dist/gifenc.esm.js'), 'quantize');
export const tesseract = async () => find(await import('tesseract.js'), 'createWorker');
