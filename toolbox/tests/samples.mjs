// Makes the files the browser test feeds to the tools. Everything in them is made up. Needs ffmpeg; HEIC needs python with pillow-heif.
import fs from 'node:fs'; import { execFileSync as sh } from 'node:child_process';
import { PDFDocument, rgb } from '@cantoo/pdf-lib'; import { zipSync, strToU8 } from 'fflate'; import { Document, Packer, Paragraph, HeadingLevel } from 'docx'; import QR from 'qrcode';
export async function samples(dir) {
  const F = (n) => dir + '/' + n, ff = (...a) => sh('ffmpeg', ['-y', '-loglevel', 'error', ...a]); if (fs.existsSync(F('done'))) return; fs.mkdirSync(dir, { recursive: true });
  ff('-f', 'lavfi', '-i', 'testsrc2=s=640x480:d=1', '-frames:v', '1', F('p.png')); ff('-i', F('p.png'), F('p.jpg')); ff('-i', F('p.png'), F('p.webp')); ff('-i', F('p.png'), '-vf', 'hue=h=90', F('p2.png')); ff('-i', F('p.png'), '-c:v', 'libaom-av1', '-still-picture', '1', F('p.avif'));
  ff('-f', 'lavfi', '-i', 'testsrc2=s=160x120:d=1:r=5', F('p.gif')); ff('-f', 'lavfi', '-i', 'sine=440:d=3', F('a.wav')); ff('-i', F('a.wav'), F('a.mp3')); ff('-i', F('a.wav'), '-ac', '2', F('b.wav')); ff('-f', 'lavfi', '-i', 'sine=440:d=3', '-f', 'lavfi', '-i', 'sine=660:d=3', '-filter_complex', 'amerge', F('st.wav'));
  ff('-f', 'lavfi', '-i', 'testsrc2=s=320x240:d=2:r=15', '-f', 'lavfi', '-i', 'sine=440:d=2', '-c:v', 'libvpx', '-c:a', 'libopus', F('v.webm'));
  fs.writeFileSync(F('p.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="#06c"/><circle cx="50" cy="30" r="20" fill="#fff"/></svg>');
  await QR.toFile(F('qr.png'), 'https://example.com', { width: 400 });
  const mk = async (word) => { const d = await PDFDocument.create(), f = await d.embedFont('Helvetica'), j = await d.embedJpg(fs.readFileSync(F('p.jpg'))); for (let i = 1; i <= 3; i++) { const p = d.addPage([595, 842]); p.drawText(`${word} page ${i}`, { x: 60, y: 740, size: 36, font: f }); p.drawText('The quick brown fox jumps over the lazy dog.', { x: 60, y: 690, size: 18, font: f }); p.drawRectangle({ x: 60, y: 640, width: 200, height: 8, color: rgb(0.9, 0.3, 0.1) }); if (i === 2) p.drawImage(j, { x: 60, y: 300, width: 400, height: 300 }); } return d; };
  fs.writeFileSync(F('d.pdf'), await (await mk('Hello')).save()); fs.writeFileSync(F('e.pdf'), await (await mk('Goodbye')).save());
  const g = await mk('Hello'), fm = g.getForm(), tf = fm.createTextField('name'); tf.setText('Ann Example'); tf.addToPage(g.getPage(0), { x: 60, y: 560, width: 200, height: 24 }); fm.createCheckBox('agree').addToPage(g.getPage(0), { x: 60, y: 520, width: 18, height: 18 }); fs.writeFileSync(F('form.pdf'), await g.save());
  const l = await mk('Hello'); l.encrypt({ userPassword: 'abc12345', ownerPassword: 'abc12345' }); fs.writeFileSync(F('locked.pdf'), await l.save());
  fs.writeFileSync(F('w.docx'), await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ text: 'Hello from Word', heading: HeadingLevel.HEADING_1 }), new Paragraph('A plain line of text.')] }] })));
  const wx = (await import('write-excel-file/node')).default; const r = wx([[{ value: 'name' }, { value: 'age' }], [{ value: 'Ann' }, { value: 31, type: Number }]]); const o = await r; fs.writeFileSync(F('x.xlsx'), Buffer.isBuffer(o) ? o : await o.toBuffer());
  fs.writeFileSync(F('z.zip'), zipSync({ 'hello.txt': strToU8('Hello'), 'dir/b.txt': strToU8('Two') })); fs.writeFileSync(F('t.txt'), 'hello'); fs.writeFileSync(F('t2.txt'), 'hello'); fs.copyFileSync('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', F('f.ttf'));
  sh(process.env.HEIC_PY || 'python3', ['-I', '-c', `import sys\nfrom PIL import Image\nimport pillow_heif\npillow_heif.register_heif_opener()\nImage.open(sys.argv[1]).convert('RGB').save(sys.argv[2])`, F('p.png'), F('p.heic')]);
  fs.writeFileSync(F('done'), '');
}
