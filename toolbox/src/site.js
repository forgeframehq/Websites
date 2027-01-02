// Everything about the site that may change lives here. Change the name once and rebuild. url is the final address, such as https://name.com: until it is set, pages ask search engines not to list them.
export const SITE = { name: 'Toolbox', tagline: 'free tools that keep your files on your device', url: '' };
// file in src/tools -> [address, name, one line]
export const CATS = {
  pdf: ['pdf-tools', 'PDF and documents', 'Merge, split, sign, shrink and convert.'],
  image: ['image-tools', 'Images', 'Convert, resize, crop, hide and make.'],
  india: ['india-tools', 'India: forms, IDs and tax', 'Photos, exams, Aadhaar, PAN, GST, tax and savings.'],
  media: ['audio-video-tools', 'Sound and video', 'Cut, convert, record and caption.'],
  text: ['text-tools', 'Text', 'Count, clean, sort and style words.'],
  data: ['data-tools', 'Data and spreadsheets', 'CSV, Excel, JSON and charts.'],
  dev: ['developer-tools', 'Developer', 'Format, test, generate and decode.'],
  codes: ['encode-decode-tools', 'Encode and decode', 'Base64, hashes, ciphers and codes.'],
  security: ['security-tools', 'Security', 'Passwords, keys and encryption.'],
  math: ['math-tools', 'Maths', 'From fractions to statistics.'],
  units: ['unit-converters', 'Unit converters', 'Length, weight, speed and sizes.'],
  money: ['money-tools', 'Money and business', 'Loans, tax, profit and savings.'],
  time: ['date-time-tools', 'Dates and time', 'Timers, time zones and calendars.'],
  health: ['health-fitness-tools', 'Health and fitness', 'BMI, calories, pace and sleep.'],
  home: ['home-cooking-tools', 'Home and cooking', 'Paint, recipes, garden and DIY.'],
  science: ['science-tools', 'Science and engineering', 'Physics, chemistry and circuits.'],
  design: ['design-css-tools', 'Colour and CSS', 'Palettes, gradients and contrast.'],
  social: ['marketing-seo-tools', 'Marketing and SEO', 'Tags, links, posts and ads.'],
  work: ['work-school-tools', 'Work and school', 'Invoices, CVs, grades and notes.'],
  fun: ['games-fun-tools', 'Games and fun', 'Dice, puzzles and quick games.'],
  device: ['file-device-tools', 'Files and device checks', 'ZIP, rename, camera and keyboard tests.'],
};
export const POPULAR = ['merge-pdf', 'heic-to-jpg', 'image-compressor', 'qr-code-generator', 'word-counter', 'percentage-calculator', 'password-generator', 'json-formatter', 'video-to-mp3', 'passport-photo-maker', 'invoice-generator', 'age-calculator'];

// "Start with a file": which tools come first, and which typing tools also take a text file (by file ending)
// Tools from other groups that a group's page also lists, first
export const ALSO = { india: ['passport-photo-maker', 'image-compressor', 'unlock-pdf'] };
export const BEST = ['image-compressor', 'passport-photo-maker', 'exam-photo-resizer', 'signature-resizer', 'image-resizer', 'crop-image', 'image-converter', 'remove-background', 'remove-exif', 'images-to-pdf', 'image-to-text', 'compress-pdf', 'compress-pdf-to-size', 'merge-pdf', 'split-pdf', 'pdf-to-jpg', 'pdf-to-word', 'add-text-to-pdf', 'protect-pdf', 'documents-to-pdf-under-size', 'video-compressor', 'video-to-mp3', 'video-trimmer', 'video-converter', 'video-to-gif', 'audio-converter', 'audio-trimmer', 'audio-volume', 'csv-viewer', 'csv-to-excel', 'csv-to-json', 'excel-viewer', 'excel-to-csv', 'word-to-pdf', 'word-to-text', 'zip-opener'];
export const TEXTS = {
  txt: 'word-counter text-to-pdf find-and-replace remove-duplicate-lines sort-lines text-compare text-to-word reading-time-calculator readability-checker remove-line-breaks remove-extra-spaces extract-emails extract-urls text-redactor word-frequency-counter uppercase-converter title-case-converter',
  md: 'markdown-editor markdown-to-pdf markdown-formatter text-to-word markdown-table-to-csv word-counter', json: 'json-formatter json-viewer json-to-csv json-to-excel json-validator json-repair json-minifier json-to-yaml json-to-xml json-to-toml jsonpath-tester json-flatten json-to-typescript json-schema-generator json-diff',
  jsonl: 'ndjson-converter', html: 'html-formatter html-minifier html-to-markdown remove-html-tags html-table-to-csv', css: 'css-formatter css-minifier', scss: 'scss-formatter', js: 'javascript-formatter javascript-minifier code-to-html', ts: 'typescript-formatter code-to-html', vue: 'vue-formatter', graphql: 'graphql-formatter',
  xml: 'xml-formatter xml-to-json xml-to-csv xml-to-yaml', yaml: 'yaml-formatter yaml-to-json yaml-to-toml', toml: 'toml-to-yaml toml-to-json', sql: 'sql-formatter sql-minifier', svg: 'svg-optimizer', ini: 'ini-to-json', properties: 'properties-to-json', env: 'env-to-json', vcf: 'vcard-to-csv', ics: 'ics-to-csv', geojson: 'geojson-to-csv', gpx: 'kml-gpx-to-csv', kml: 'kml-gpx-to-csv', log: 'find-and-replace filter-lines word-counter extract-emails text-compare',
};
export const ALIAS = { yml: 'yaml', htm: 'html', markdown: 'md', mjs: 'js', text: 'txt' };
