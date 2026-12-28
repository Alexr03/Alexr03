// Draws the terminal session as one picture, on nothing, so GitHub's page shows through. The letters are JetBrains Mono as
// outlines, because a picture in a README can't load a font.
import { readFileSync } from 'node:fs';

const glyphs = JSON.parse(readFileSync(new URL('glyphs.json', import.meta.url)));
const MARK = {
	x: '.......... .......... .......... .......... ###....### ###....### .###..###. ..######.. ...####... ...####... ..######.. .###..###. ###....### ###....###'.split(' '),
	3: '..#######. .######### ########## ###....### .......### ....#####. ....####.. ....#####. .......### .......### ###....### ########## .######### ..#######.'.split(' ')
};
/**
 * GitHub swaps a picture for the theme someone picked by rewriting its media queries, and one that asks for a theme
 * and a width comes out as the theme alone. So phones get one picture for both themes: it follows the phone's own
 * setting, in colours that can still be read when GitHub is set to the other one.
 */
const LOOKS = {
	dark: { blue: '#008cff', text: '#e6edf3', dim: '#3d4a5f', soft: '#9aa9c0', three: '#e9eef8', swatch: ['#0b1d38', '#13549f', '#008cff', '#3ba7ff', '#b0c9f3', '#e9eef8'], heat: ['#161d29', '#0f3a6b', '#1259a8', '#008cff', '#8ec9ff'] },
	light: { blue: '#0074d6', text: '#1f2328', dim: '#b6c2d3', soft: '#59636e', three: '#08090d', swatch: ['#08090d', '#0b1d38', '#13549f', '#008cff', '#8ec9ff', '#cbe5ff'], heat: ['#eff2f5', '#b9ddff', '#5cb3ff', '#0a7ee0', '#0b3f78'] },
	phone: Object.fromEntries(['blue', 'text', 'dim', 'soft', 'three'].map((k) => [k, `var(--${k})`]))
};
LOOKS.phone.swatch = ['#0b1d38', '#13549f', '#008cff', '#3ba7ff', '#8ec9ff', '#b0c9f3'];
LOOKS.phone.heat = ['#8b98a933', 'var(--h1)', 'var(--h2)', 'var(--h3)', 'var(--h4)'];
const PHONE = 'svg{--blue:#0a7ee0;--text:#57606a;--dim:#8b98a9;--soft:#6e7781;--three:#57606a;--h1:#8ec9ff;--h2:#3ba7ff;--h3:#0a7ee0;--h4:#1259a8}@media (prefers-color-scheme:dark){svg{--blue:#1a95ff;--text:#a9b6c6;--dim:#57657a;--soft:#8b98a9;--three:#a9b6c6;--h1:#1259a8;--h2:#0a7ee0;--h3:#3ba7ff;--h4:#8ec9ff}}';

function wrap(words, most) {
	const lines = [''];
	for (const w of words.split(' ')) {
		const last = lines.at(-1);
		if (last && last.length + 1 + w.length > most) lines.push(w);
		else lines[lines.length - 1] = last ? `${last} ${w}` : w;
	}
	return lines;
}

/** The whole session in one picture, since that gives it one clock: a command only starts when the last one is done. */
export function session(commands, look) {
	const phone = look === 'phone';
	const c = LOOKS[look];
	const W = phone ? 400 : 846, size = phone ? 15 : 14.5, step = size * 0.6, high = phone ? 22 : 21;
	const used = new Set();
	const r = (n) => +n.toFixed(1);
	const say = (words, x, y, fill, bold) => {
		const kind = bold ? 'b' : 'r';
		return `<g fill="${fill}">${[...words].map((ch, i) => {
			if (!glyphs[kind][ch]) return ''; // spaces, and anything odd in the release notes
			used.add(kind + ch);
			return `<use href="#${kind}${ch.charCodeAt(0)}" x="${r(x + i * step)}" y="${r(y)}"/>`;
		}).join('')}</g>`;
	};
	const parts = [];
	let when = 400;
	const TYPED = 70;
	const line = (inside, wait = 0) => parts.push(`<g class="l" style="animation-delay:${(when += wait)}ms">${inside}</g>`);
	const cursor = (x, y, more) => `<path fill="${c.text}" d="M${r(x)} ${r(y - 13)}h${r(step)}v17h${r(-step)}z" ${more}/>`;
	/** A command, a key at a time, with the cursor walking ahead of it. */
	const type = (words, y, stays) => {
		const from = when;
		[...words].forEach((ch, i) => parts.push(`<g class="l" style="animation-delay:${(when += TYPED)}ms">${say(ch, (i + 2) * step, y, c.text)}</g>`));
		const walk = `--w:${r(words.length * step)}px;animation:walk ${when - from}ms steps(${words.length}) ${from}ms both`;
		if (stays) parts.push(`<g style="${walk}"><g class="l" style="animation-delay:${from}ms">${cursor(2 * step, y, 'class="c"')}</g></g>`);
		else parts.push(`<g class="gone" style="animation-delay:${(when += 180)}ms"><g class="l" style="animation-delay:${from}ms"><g style="${walk}">${cursor(2 * step, y, '')}</g></g></g>`);
	};

	let tall = 0;
	for (const body of commands) {
		parts.push(`<g transform="translate(0 ${Math.round(tall)})">`);
		line(say('~', 0, 18, c.blue, true), tall ? 200 : 0);
		tall += body({ c, W, phone, step, high, r, say, line, type, at: (ms) => (ms === undefined ? when : (when = ms)) }) + 24;
		parts.push('</g>');
		when += 350; // long enough to see it's done
	}

	const defs = [...used].map((k) => `<path id="${k[0]}${k.charCodeAt(1)}" transform="scale(${size / 100})" d="${glyphs[k[0]][k[1]]}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(tall - 16)}">
<style>${phone ? PHONE : ''}@keyframes on{from{opacity:0}}@keyframes off{to{opacity:0}}@keyframes blink{50%{opacity:0}}@keyframes walk{to{transform:translateX(var(--w))}}@keyframes tell{from{clip-path:inset(-4px 100% -4px 0)}to{clip-path:inset(-4px 0 -4px 0)}}.l{animation:on .01s backwards}.gone{animation:off .01s forwards}.v{animation:tell .32s steps(24) backwards}.w{animation:tell .9s linear backwards}.c{animation:blink 1.1s step-end infinite}@media (prefers-reduced-motion:reduce){.l,.v,.w,.c{animation:none}}</style>
<defs>${defs}</defs>
${parts.join('\n')}
</svg>\n`;
}

export const fetched = (rows) => ({ c, phone, W, step, high, r, say, line, type, at }) => {
	type('x3fetch', 18, false);

	const px = phone ? 9 : 10.4, py = phone ? 9.6 : 11;
	const mx = 0, my = phone ? 40 : 66;
	const start = at();
	for (let y = 0; y < 14; y++) {
		let row = '';
		for (const [name, from, fill] of [['x', 0, c.blue], [3, 12, c.three]])
			for (const m of MARK[name][y].matchAll(/#+/g)) row += `<path fill="${fill}" d="M${r(mx + (from + m.index) * px)} ${r(my + y * py)}h${r(m[0].length * px)}v${r(py + (y < 13 ? 1 : 0))}h${r(-m[0].length * px)}z"/>`;
		line(row, 45);
	}
	if (!phone) at(start); // side by side, so they come down together

	const x = phone ? 0 : 282;
	let y = phone ? my + 14 * py + 36 : 54;
	line(say('alex', x, y, c.blue, true) + say('@', x + 4 * step, y, c.text) + say('x3.dev', x + 5 * step, y, c.blue, true), 60);
	line(`<path fill="${c.dim}" d="M${x} ${y + 11}h${r(11 * step)}v1.5h${r(-11 * step)}z"/>`);
	y += 10;
	const col = 11;
	const most = Math.floor((W - x) / step) - col;
	for (const [key, words] of rows)
		wrap(words, most).forEach((part, i) => {
			y += high;
			line((i ? '' : say(key, x, y, c.blue, true)) + `<g class="v" style="animation-delay:${at() + 110}ms">${say(part, x + col * step, y, c.text)}</g>`, 110);
		});
	y += 16;
	line(c.swatch.map((s, i) => `<path fill="${s}" d="M${x + i * 30} ${y}h30v16h-30z"/>`).join(''), 300);
	return y + 16;
};

/** years: { year, weeks }, newest first: a line for each year and a square for each week in it. */
export const graph = (years) => ({ c, phone, W, step, r, say, line, type, at }) => {
	type('x3graph', 18, false);
	const uk = (n) => n.toLocaleString('en-GB');
	const x = 5 * step, across = (W - x - 6 * step) / 53, down = 16, tall = 11;
	const heat = (n) => (n >= 70 ? 4 : n >= 30 ? 3 : n >= 10 ? 2 : n ? 1 : 0);
	let y = 30;
	for (const { year, weeks } of years) {
		y += down;
		const tones = c.heat.map(() => '');
		weeks.forEach((n, i) => (tones[heat(n)] += `M${r(x + i * across)} ${y - tall + 1}h${r(across * 0.8)}v${tall}h${r(-across * 0.8)}z`));
		const sum = uk(weeks.reduce((a, b) => a + b, 0));
		line(say(String(year), 0, y, c.blue, true) + `<g class="w" style="animation-delay:${at() + 90}ms">${tones.map((d, i) => d && `<path fill="${c.heat[i]}" d="${d}"/>`).join('')}</g>` + say(sum, W - sum.length * step, y, c.soft), 90);
	}
	y += 28;
	line(say(phone ? 'A square for each week' : 'A square for each week. The strongest colour is 70 contributions or more', 0, y, c.soft), 500);
	return y + 6;
};

/** items: [depth, name, words, words on a phone]. The branches are lines, since the font has none. */
export const tree = (items) => ({ c, phone, step, high, r, say, line, type }) => {
	type('tree projects', 18, false);
	const wide = phone ? 14 : 26, mid = high / 2;
	let y = 18 + high + 6;
	line(say('projects', 0, y, c.blue, true), 60);
	items.forEach(([depth, name, long, short], i) => {
		y += high;
		let d = '';
		const more = (level) => {
			const next = items.slice(i + 1).find((o) => o[0] <= level);
			return next?.[0] === level;
		};
		for (let level = 0; level < depth; level++) if (more(level)) d += `M${r(level * wide + 4)} ${r(y - 5 - mid)}v${high}`;
		d += `M${r(depth * wide + 4)} ${r(y - 5 - mid)}v${r(more(depth) ? high : mid)}M${r(depth * wide + 4)} ${r(y - 5)}h${wide - 9}`;
		const x = (depth + 1) * wide;
		const words = phone ? short : long;
		line(`<path fill="none" stroke="${c.dim}" stroke-width="1.5" d="${d}"/>` + say(name, x, y, depth ? c.text : c.blue, !depth) + (words ? say(words, phone ? 13 * step : 168, y, depth ? c.soft : c.text) : ''), 50);
	});
	return y + 6;
};

/** log: { date, name, tag, note }, oldest first. The last command, so it ends on a prompt. */
export const tail = (log) => ({ c, phone, W, step, high, say, line, type, at }) => {
	type('tail releases.log', 18, false);
	let y = 24;
	for (const { date, name, tag, note } of log) {
		y += high;
		const x = phone ? 7 * step : 8 * step;
		const most = Math.floor(W / step) - (phone ? 7 : 30);
		const [first = '', cut] = wrap(note, most - 3);
		const said = cut ? `${first}...` : first;
		let row = say(date, 0, y, c.soft) + say(name, x, y, c.blue, true) + say(tag, x + 10 * step, y, c.text);
		if (said && phone) (y += high - 3), (row += say(said, x, y, c.soft));
		else if (said) row += say(said, 30 * step, y, c.soft);
		line(row, 90);
	}
	y += high + 14;
	line(say('~', 0, y, c.blue, true), 250);
	at(at() + 200);
	type('open x3.dev', y, true);
	return y;
};
