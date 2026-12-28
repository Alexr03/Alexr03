// Draws x3Dev in the squares of GitHub's own contribution graph, on nothing, so the page shows through.

/** x3Dev, two weeks high: a small x, a big 3. */
const LETTERS = [
	'.......... .......... .......... .......... ###....### ###....### .###..###. ..######.. ...####... ...####... ..######.. .###..###. ###....### ###....###',
	'..#######. .######### ########## ###....### .......### ....#####. ....####.. ....#####. .......### .......### ###....### ########## .######### ..#######.',
	'#########.. ##########. ########### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ###.....### ########### ##########. #########..',
	'.......... .......... .......... .......... ..######.. .########. ###....### ###....### ########## ########## ###....... ###....##. .########. ..######..',
	'.......... .......... .......... .......... ###....### ###....### ###....### .###..###. .###..###. .###..###. ..######.. ..######.. ...####... ...####...'
].map((l) => l.split(' '));
const blocks = [];
let wide = 0;
LETTERS.forEach((rows, i) => {
	rows.forEach((r, row) => [...r].forEach((on, k) => on === '#' && blocks.push({ col: wide + k + 2, row: row + 1, x3: i < 2 })));
	wide += rows[0].length + 2;
});
const COLS = wide + 2, ROWS = 16;
blocks.sort((a, b) => a.col - b.col || a.row - b.row);
export const BUSY = blocks.length;

// from the quietest of the busy days to the busiest; `none` is GitHub's own colour for a day with nothing
export const LOOKS = {
	dark: { none: '#151b23', x3: ['#0a64b8', '#0a76d8', '#008cff', '#3ba7ff'], dev: ['#93acd6', '#b4c8ea', '#d2dff5', '#f0f4fc'] },
	light: { none: '#eff2f5', x3: ['#4aaeff', '#1f9aff', '#008cff', '#0074d6'], dev: ['#46546c', '#2f3b50', '#1b2434', '#08090d'] }
};

/** The saved calendar: "3:5" is three quiet days and then one with five contributions. */
export function unpack(days) {
	return Object.keys(days).map(Number).sort((a, b) => a - b).flatMap((year) => days[year].split(' ').filter(Boolean).map((p) => +p.split(':').at(-1)));
}

export function hero(days, look) {
	const all = unpack(days);
	const busy = all.map((n, at) => ({ n, at })).sort((a, b) => b.n - a.n).slice(0, BUSY).map((d, i) => ({ ...d, level: 3 - Math.floor((i / BUSY) * 4) })).sort((a, b) => a.at - b.at);
	const { none, x3, dev } = LOOKS[look];
	const square = (col, row) => `x="${col * 13 + 1}" y="${row * 13 + 1}"`;
	let empty = '';
	for (let col = 0; col < COLS; col++) for (let row = 0; row < ROWS; row++) empty += `<use href="#q" ${square(col, row)}/>`;
	const name = blocks.map((b, i) => `<use href="#q" class="b" style="animation-delay:${200 + Math.round((i / BUSY) * 1300) + ((i * 97) % 240)}ms" fill="${(b.x3 ? x3 : dev)[busy[i]?.level ?? 0]}" ${square(b.col, b.row)}/>`);
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * 13 - 1} ${ROWS * 13 - 1}" role="img" aria-label="x3Dev">
<style>@keyframes in{from{opacity:0}}.b{animation:in .35s ease-out backwards}@media (prefers-reduced-motion:reduce){.b{animation:none}}</style>
<defs><rect id="q" width="10" height="10" rx="2"/></defs>
<g fill="${none}">${empty}</g>
${name.join('\n')}
</svg>\n`;
}
