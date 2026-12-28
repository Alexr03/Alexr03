// Draws the x3fetch readout, on nothing, so GitHub's page shows through. The letters are JetBrains Mono as
// outlines, because a picture in a README can't load a font.
import { readFileSync } from 'node:fs';

const glyphs = JSON.parse(readFileSync(new URL('glyphs.json', import.meta.url)));
const MARK = {
	x: '.......... .......... .......... .......... ###....### ###....### .###..###. ..######.. ...####... ...####... ..######.. .###..###. ###....### ###....###'.split(' '),
	3: '..#######. .######### ########## ###....### .......### ....#####. ....####.. ....#####. .......### .......### ###....### ########## .######### ..#######.'.split(' ')
};
const LOOKS = {
	dark: { blue: '#008cff', text: '#e6edf3', dim: '#3d4a5f', three: '#e9eef8', swatch: ['#0b1d38', '#13549f', '#008cff', '#3ba7ff', '#b0c9f3', '#e9eef8'] },
	light: { blue: '#0074d6', text: '#1f2328', dim: '#b6c2d3', three: '#08090d', swatch: ['#08090d', '#0b1d38', '#13549f', '#008cff', '#8ec9ff', '#cbe5ff'] }
};

function wrap(words, most) {
	const lines = [''];
	for (const w of words.split(' ')) {
		const last = lines.at(-1);
		if (last && last.length + 1 + w.length > most) lines.push(w);
		else lines[lines.length - 1] = last ? `${last} ${w}` : w;
	}
	return lines;
}

export function draw(rows, look, phone) {
	const c = LOOKS[look];
	const W = phone ? 400 : 846, size = phone ? 15 : 14.5, step = size * 0.6, high = phone ? 23 : 24;
	const used = new Set();
	const r = (n) => +n.toFixed(1);
	const say = (words, x, y, fill, bold) => {
		const kind = bold ? 'b' : 'r';
		return `<g fill="${fill}">${[...words].map((ch, i) => {
			if (ch === ' ') return '';
			if (!glyphs[kind][ch]) throw new Error(`No drawing of "${ch}"`);
			used.add(kind + ch);
			return `<use href="#${kind}${ch.charCodeAt(0)}" x="${r(x + i * step)}" y="${r(y)}"/>`;
		}).join('')}</g>`;
	};
	const parts = [];
	const TYPED = 95;
	let when = 500; // a moment on the empty prompt, then the command, then the answer line by line
	const line = (inside, wait = 0) => parts.push(`<g class="l" style="animation-delay:${(when += wait)}ms">${inside}</g>`);
	const cursor = (x, y, more) => `<path fill="${c.text}" d="M${r(x)} ${r(y - 13)}h${r(step)}v17h${r(-step)}z" ${more}/>`;
	/** A command, a key at a time, with the cursor walking ahead of it. */
	const type = (words, y, stays) => {
		const from = when;
		[...words].forEach((ch, i) => parts.push(`<g class="l" style="animation-delay:${(when += TYPED)}ms">${say(ch, (i + 2) * step, y, c.text)}</g>`));
		const walk = `--w:${r(words.length * step)}px;animation:walk ${when - from}ms steps(${words.length}) ${from}ms both`;
		if (stays) parts.push(`<g style="${walk}"><g class="l" style="animation-delay:${from - 300}ms">${cursor(2 * step, y, 'class="c"')}</g></g>`);
		else parts.push(`<g class="gone" style="animation-delay:${(when += 260)}ms"><g style="${walk}">${cursor(2 * step, y, '')}</g></g>`);
	};

	parts.push(say('~', 0, 18, c.blue, true));
	type('x3fetch', 18, false);

	const px = phone ? 9 : 10.4, py = phone ? 9.6 : 11;
	const mx = 0, my = phone ? 44 : 78;
	const start = when;
	for (let y = 0; y < 14; y++) {
		let row = '';
		for (const [name, at, fill] of [['x', 0, c.blue], [3, 12, c.three]])
			for (const m of MARK[name][y].matchAll(/#+/g)) row += `<path fill="${fill}" d="M${r(mx + (at + m.index) * px)} ${r(my + y * py)}h${r(m[0].length * px)}v${r(py + (y < 13 ? 1 : 0))}h${r(-m[0].length * px)}z"/>`;
		line(row, 45);
	}
	if (!phone) when = start; // side by side, so they come down together

	const x = phone ? 0 : 282;
	let y = phone ? my + 14 * py + 38 : 62;
	line(say('alex', x, y, c.blue, true) + say('@', x + 4 * step, y, c.text) + say('x3.dev', x + 5 * step, y, c.blue, true), 60);
	line(`<path fill="${c.dim}" d="M${x} ${y + 11}h${r(11 * step)}v1.5h${r(-11 * step)}z"/>`);
	y += 10;
	const col = 11;
	const most = Math.floor((W - x) / step) - col;
	for (const [key, words] of rows)
		wrap(words, most).forEach((part, i) => {
			y += high;
			line((i ? '' : say(key, x, y, c.blue, true)) + `<g class="v" style="animation-delay:${when + 110}ms">${say(part, x + col * step, y, c.text)}</g>`, 110);
		});
	y += 22;
	line(c.swatch.map((s, i) => `<path fill="${s}" d="M${x + i * 30} ${y}h30v16h-30z"/>`).join(''), 300);
	y += phone ? 50 : 46;
	line(say('~', 0, y, c.blue, true), 250);
	when += 900;
	type('open x3.dev', y, true);

	const defs = [...used].map((k) => `<path id="${k[0]}${k.charCodeAt(1)}" transform="scale(${size / 100})" d="${glyphs[k[0]][k[1]]}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(y + 10)}">
<style>@keyframes on{from{opacity:0}}@keyframes off{to{opacity:0}}@keyframes blink{50%{opacity:0}}@keyframes walk{to{transform:translateX(var(--w))}}@keyframes tell{from{clip-path:inset(-4px 100% -4px 0)}to{clip-path:inset(-4px 0 -4px 0)}}.l{animation:on .01s backwards}.gone{animation:off .01s forwards}.v{animation:tell .32s steps(24) backwards}.c{animation:blink 1.1s step-end infinite}@media (prefers-reduced-motion:reduce){.l,.v,.c{animation:none}}</style>
<defs>${defs}</defs>
${parts.join('\n')}
</svg>\n`;
}
