// Draws the project pictures in art/. Only needed when one of them changes: node build/panels.cjs <X3Dev checkout>
// Needs Playwright. The words are repeated as alt text in the README, so change both.
const { chromium } = require('playwright');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const site = process.argv[2];
const data = (p, type) => `data:${type};base64,${readFileSync(join(site, p)).toString('base64')}`;
const img = (n) => data(`static/img/${n}.webp`, 'image/webp');
const font = (f, file, w) => `@font-face{font-family:${f};font-weight:${w};src:url(${data(`src/lib/fonts/${file}.woff2`, 'font/woff2')})}`;
const css = `${font('Chakra', 'chakra-petch-latin-700-normal', 700)}${font('Barlow', 'barlow-latin-500-normal', 500)}
*{margin:0;box-sizing:border-box}body{background:transparent;font:500 25px/1.36 Barlow;width:max-content}
.p{position:relative;overflow:hidden;width:1200px;height:400px;color:var(--fg);clip-path:polygon(0 0,calc(100% - 28px) 0,100% 28px,100% 100%,28px 100%,0 calc(100% - 28px))}
.bg,.shot{position:absolute;inset:0}.shot img{position:absolute;display:block}
h2{font:700 76px/1 Chakra;transform:skewX(-10deg);transform-origin:0 100%;letter-spacing:-1px}h2 b{color:var(--x,#008cff)}
.t{position:absolute;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:20px}
.blue{--fg:#08090d;background:#008cff}.ink{--fg:#e9eef8;background:#08090d}.sea{--fg:#e9eef8;background:#0b1d38}
.phone .p{width:480px;height:440px;font-size:23px;line-height:1.32}.phone h2{font-size:56px}.phone .t{inset:auto 24px 24px;gap:12px;justify-content:flex-end}

.pair{width:600px;padding-right:8px}.pair.r{padding:0 0 0 8px}.tile{width:592px;height:336px}.tile h2{position:absolute;left:28px;bottom:22px;font-size:68px;z-index:2}`;

// [file, colour, name, words, picture side, picture css, phone picture css]
const wide = [
	['tcadmin', 'blue', 'TCAdmin', 'The control panel game server hosts run their business on. I’ve worked on it since 2015 and kickstarted version 3.', 'right', [['tcadmin', 'left:420px;top:0;width:860px']], [['tcadmin', 'left:-90px;top:0;width:640px']]],
	['strp', 'sea', 'STRP', 'Four roleplay servers by Space Turtles. I’m DevOps on the crew, and I built the police radio and the MDT.', 'left', [['mdt-suspect', 'left:-150px;top:-14px;width:830px'], ['strp', 'left:452px;top:26px;width:200px;rotate:-6deg']], [['mdt-suspect', 'left:-120px;top:-10px;width:640px'], ['strp', 'left:322px;top:54px;width:134px;rotate:-6deg']]],
	['x3gps', 'ink', '<b>x3</b>GPS', 'A GTA VI mod that lets the GPS take the sensible way, and paints arrows on the road.', 'right', [['x3gps-slip', 'left:468px;top:-62px;width:760px']], [['x3gps-slip', 'left:0;top:-38px;width:490px']]]
];
const pics = (l) => l.map(([n, s]) => `<img src="${img(n)}" style="${s}">`).join('');
const html = [];
for (const [file, tone, name, words, side, big, small] of wide) {
	const right = side === 'right';
	const clip = right ? 'polygon(48% 0,100% 0,100% 100%,40% 100%)' : 'polygon(0 0,56% 0,48% 100%,0 100%)';
	const edge = right ? 'polygon(47.3% 0,48% 0,40% 100%,39.3% 100%)' : 'polygon(56% 0,56.7% 0,48.7% 100%,48% 100%)';
	html.push([file, `<div class="p ${tone}"><div class="shot" style="clip-path:${clip}">${pics(big)}</div><i class="bg" style="background:${tone === 'blue' ? '#08090d' : '#008cff'};clip-path:${edge}"></i><div class="t" style="${right ? 'left:48px;width:420px' : 'left:700px;width:440px'}"><h2>${name}</h2><p>${words}</p></div></div>`, 1.5]);
	html.push([`${file}-phone`, `<div class="phone"><div class="p ${tone}"><div class="shot" style="clip-path:polygon(0 0,100% 0,100% 200px,0 236px)">${pics(small)}</div><i class="bg" style="background:${tone === 'blue' ? '#08090d' : '#008cff'};clip-path:polygon(0 236px,100% 200px,100% 205px,0 241px)"></i><div class="t"><h2>${name}</h2><p>${words}</p></div></div></div>`, 2]);
}
for (const [file, name, tone, pic] of [
	['x3inferno', '<b>x3</b>Inferno', 'ink', ['inferno', 'left:0;top:-30px;width:600px']],
	['x3vice', '<b>x3</b>Vice', 'ink', ['x3vice', 'left:-400px;top:-46px;width:1000px']],
	['squawk', 'Squawk', 'ink', ['squawk-dusk', 'left:-20px;top:-20px;width:680px']],
	['layerlift', 'LayerLift', 'ink', ['layerlift', 'left:-150px;top:-96px;width:760px']]
]) html.push([file, `<div class="cut pair ${file === 'x3vice' || file === 'layerlift' ? 'r' : ''}"><div class="p tile ${tone}"><div class="shot" style="clip-path:polygon(0 0,100% 0,100% 56%,0 76%)">${pics([pic])}</div><i class="bg" style="background:#008cff;clip-path:polygon(0 76%,100% 56%,100% 58%,0 78%)"></i><h2>${name}</h2></div></div>`, 1.5]);

(async () => {
	const browser = await chromium.launch();
	for (const [file, body, scale] of html) {
		const page = await browser.newPage({ viewport: { width: 1300, height: 600 }, deviceScaleFactor: scale });
		await page.setContent(`<style>${css}</style>${body}`);
		await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
		const png = await page.locator('.cut, .p').first().screenshot({ omitBackground: true });
		// the browser turns it into WebP, which keeps the see-through corners
		const webp = await page.evaluate(async (b64) => {
			const i = new Image();
			i.src = `data:image/png;base64,${b64}`;
			await i.decode();
			const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height });
			c.getContext('2d').drawImage(i, 0, 0);
			return c.toDataURL('image/webp', 0.86).split(',')[1];
		}, png.toString('base64'));
		writeFileSync(join(__dirname, '../art', `${file}.webp`), Buffer.from(webp, 'base64'));
		await page.close();
	}
	await browser.close();
})();
