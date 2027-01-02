// Files copied as they are to /lib by build.mjs (workers, language data).
export const asset = (p) => new URL('../lib/' + p, import.meta.url).href;
