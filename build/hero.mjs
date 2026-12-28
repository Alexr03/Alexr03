// Draws the picture at the top of the README, wide and for phones. Same blocks, colours and slant as x3.dev.
import { readFileSync } from 'node:fs';

const text = JSON.parse(readFileSync(new URL('letters.json', import.meta.url)));

/** x3Dev, two weeks high: a small x, a big 3. */
const LETTERS = [
	'.......... .......... .......... .......... ###....### ###....### .###..###. ..######.. ...####... ...####... ..######.. .###..###. ###....### ###....###',
	'..#######. .######### ########## ###....### .......### ....#####. ....####.. ....#####. .......### .......### ###....### ########## .######### ..#######.',
	'#########.. ##########. ########### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ########### ##########. #########..',
	'.......... .......... .......... .......... ..######.. .########. ###....### ###....### ########## ########## ###....... ###....##. .########. ..######..',
	'.......... .......... .......... .......... ###....### ###....### ###....### .###..###. .###..###. .###..###. ..######.. ..######.. ...####... ...####...'
].map((l) => l.split(' '));
const ROWS = 14;
const blocks = [];
let COLS = 0;
LETTERS.forEach((rows, i) => {
	rows.forEach((r, row) => [...r].forEach((on, k) => on === '#' && blocks.push({ col: COLS + k, row, x3: i < 2 })));
	COLS += rows[0].length + 2;
});
COLS -= 2;
/** The blue ends in the gap between the 3 and the D. */
const SPLIT = 23;
blocks.sort((a, b) => a.col - b.col || a.row - b.row);

const BLUE = '#008cff', INK = '#08090d';
const WHITE = ['#cbe5ff', '#e0f0ff', '#f2f9ff', '#ffffff'];
const ICE = ['#b0c9f3', '#c9daf7', '#dfe9fb', '#f4f7fd'];
const DARK = ['#0d2440', '#0b1a2e', '#090f19', '#08090d'];
const TONES = ['#0d1523', '#0f2c52', '#113f76', '#13549f', '#1a70cb'];
const tone = (n) => (n > 20 ? 4 : n > 7 ? 3 : n > 2 ? 2 : n ? 1 : 0);

/** The saved calendar: "3:5" is three quiet days and then one with five contributions. */
export function unpack(days, today = new Date()) {
	return Object.keys(days).map(Number).sort((a, b) => b - a).map((year) => {
		const counts = days[year].split(' ').filter(Boolean).flatMap((p) => {
			const [gap, n] = p.includes(':') ? p.split(':').map(Number) : [0, +p];
			return [...Array(gap).fill(0), n];
		});
		const first = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7; // Monday is the top row
		const end = Math.min(Date.UTC(year, 11, 31), +today);
		const out = [];
		for (let k = 0, at = Date.UTC(year, 0, 1); at <= end; k++, at += 864e5) out.push({ at, n: counts[k] ?? 0, week: Math.floor((k + first) / 7), row: (k + first) % 7 });
		return { year, days: out };
	});
}

const r = (n) => +n.toFixed(1);
const put = (key, x, y, size, fill) => `<path fill="${fill}" transform="translate(${r(x)} ${r(y)}) scale(${size / 100})" d="${text[key].d}"/>`;
function digits(kind, value, x, y, size, fill) {
	let out = '';
	for (const c of value) (out += put(kind + c, x, y, size, fill)), (x += (text[kind + c].w * size) / 100);
	return [out, x];
}

/** Which day each block is: the busiest ones, in order from the left, brighter when busier. */
function wear(bands) {
	const busy = bands.flatMap((b) => b.days).filter((d) => d.n).sort((a, b) => b.n - a.n).slice(0, blocks.length);
	const level = new Map(busy.map((d, i) => [d, 3 - Math.floor((i / busy.length) * 4)]));
	busy.sort((a, b) => a.at - b.at);
	return blocks.map((b, i) => ({ ...b, level: level.get(busy[i]) ?? 0 }));
}

export function hero(days, phone, today) {
	const bands = unpack(days, today);
	const total = bands.reduce((n, b) => n + b.days.reduce((s, d) => s + d.n, 0), 0).toLocaleString('en-GB');
	const W = phone ? 480 : 1200, H = phone ? 552 : 640;
	const lean = phone ? 0.2 : (W * 0.16) / H;

	// the name along the foot, or under the text on a phone
	const across = phone ? (W - 40) / (COLS + ROWS * 1.05 * 0.2) : 17;
	const down = across * (phone ? 1.05 : 0.95);
	const top = phone ? 262 : H - 22 - ROWS * down;
	const zero = phone ? 20 + (top + ROWS * down) * lean : W * 0.55 - SPLIT * across;
	const slant = (x, y, wide, high) => `M${r(x)} ${r(y)}h${r(wide)}l${r(-high * lean)} ${r(high)}h${r(-wide)}z`;
	const cell = (col, y) => slant(zero - y * lean + col * across, y, across * 0.86, down * 0.84);

	const parts = [];
	const seam = phone ? top + ROWS * down + 16 : 0; // where the blue stops on a phone
	parts.push(phone ? `<path fill="${BLUE}" d="M0 0H${W}V${r(seam)}L0 ${r(seam + 34)}z"/>` : `<path fill="${BLUE}" d="M0 0H${r(W * 0.55)}L${r(W * 0.39)} ${H}H0z"/>`);

	// quiet days around the name
	for (const blue of phone ? [true] : [true, false]) {
		let d = '';
		for (let row = 0; row < ROWS; row++) {
			const y = top + row * down, x0 = zero - y * lean;
			const from = blue ? -Math.ceil(x0 / across) - 1 : SPLIT, to = blue && !phone ? SPLIT : Math.ceil((W - x0) / across) + 1;
			for (let col = from; col < to; col++) d += cell(col, y);
		}
		parts.push(`<path fill="${blue ? '#0083ee' : '#0d1523'}" d="${d}"/>`);
	}

	// the name itself: every block lands once, left to right, and then it all holds still
	const worn = wear(bands);
	parts.push(...worn.map((b, i) => `<path class="b" style="animation-delay:${Math.round(250 + (i / worn.length) * 1300 + ((i * 97) % 260))}ms" fill="${(b.x3 ? WHITE : phone ? DARK : ICE)[b.level]}" d="${cell(b.col, top + b.row * down)}"/>`));

	if (phone) {
		parts.push(put('name', 22, 76, 62, INK));
		['p1', 'p2', 'p3', 'p4'].forEach((k, i) => parts.push(put(k, 24, 120 + i * 32, 26, INK)));
	} else {
		parts.push(put('name', 48, 118, 84, INK));
		['l1', 'l2', 'l3'].forEach((k, i) => parts.push(put(k, 51, 180 + i * 37, 26, INK)));
	}

	// a band for each of the last years
	const label = phone ? 58 : 56;
	const head = phone ? seam + 72 : 48;
	const first = phone ? head + 20 : 74;
	const show = bands.slice(0, phone ? 1 : 6);
	const week = phone ? (W - 24 - label - 24) / 53.2 : 9.1, day = phone ? 8 : (top - first - 18) / (show.length * 8.6 - 1.6);
	const left = (y) => (phone ? 24 + label + (H - y) * 0.2 - 12 : W * 0.55 - y * lean + label);
	const [num, x] = digits('n', total, phone ? 24 : W * 0.55 - head * lean + 24, head, phone ? 26 : 26, '#fff');
	parts.push(num, put('count', x + 1, head, phone ? 20 : 22, '#a9bfe4'));
	show.forEach((b, i) => {
		const y0 = first + i * day * 8.6;
		const tones = TONES.map(() => '');
		for (const d of b.days) {
			const y = y0 + d.row * day;
			tones[tone(d.n)] += slant(left(y) + d.week * week, y, week * 0.78, day * 0.76);
		}
		const size = phone ? 17 : 16;
		parts.push(digits('y', String(b.year), left(y0 + day * 4) - label + (phone ? 0 : 14), y0 + day * 3.8 + size * 0.3, size, '#6f8db8')[0]);
		parts.push(`<path fill="${TONES[0]}" d="${tones[0]}"/><g class="y" style="animation-delay:${300 + (show.length - 1 - i) * 220}ms">${tones.slice(1).map((d, k) => d && `<path fill="${TONES[k + 1]}" d="${d}"/>`).join('')}</g>`);
	});

	const cut = phone ? 18 : 28; // the brand's cut corners
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="x3Dev, Alex Redding. ${total} contributions on GitHub since 2015.">
<style>@keyframes land{from{opacity:0;transform:translateY(-${Math.round(down * 2.4)}px)}}@keyframes lit{from{opacity:0}}.b{animation:land .26s cubic-bezier(.2,.7,.3,1) backwards}.y{animation:lit .7s ease-out backwards}@media (prefers-reduced-motion:reduce){.b,.y{animation:none}}</style>
<clipPath id="c"><path d="M0 0H${W - cut}L${W} ${cut}V${H}H${cut}L0 ${H - cut}z"/></clipPath>
<g clip-path="url(#c)"><path fill="${INK}" d="M0 0H${W}V${H}H0z"/>
${parts.join('\n')}
</g></svg>\n`;
}
