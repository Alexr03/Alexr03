// Run every day by .github/workflows/main.yml: asks GitHub for new numbers, then redraws art/ and the alt text
// in the README. Without an answer it keeps the numbers it had.
import { readFileSync, writeFileSync } from 'node:fs';
import { draw } from './fetch.mjs';

const USER = 'Alexr03';
const MODS = ['x3GPS', 'x3Vice', 'x3Inferno', 'x3Console', 'x3QoL', 'x3TV', 'x3CEF'];
const here = (f) => new URL(f, import.meta.url);
const read = (f) => JSON.parse(readFileSync(here(f), 'utf8'));
const token = process.env.GITHUB_TOKEN;
const headers = { accept: 'application/vnd.github+json', 'user-agent': 'profile-readme', ...(token && { authorization: `Bearer ${token}` }) };

async function ask(url, body) {
	const res = await fetch(`https://api.github.com/${url}`, { headers, method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
	if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${url}`);
	return res.json();
}

function pack(counts) {
	const out = [];
	let gap = 0;
	for (const n of counts) {
		if (n) out.push(gap ? `${gap}:${n}` : `${n}`), (gap = 0);
		else gap++;
	}
	return out.join(' ');
}

const days = read('days.json');
const mods = read('mods.json');

if (token) {
	try {
		// on New Year's Day the year before still has a last day to come in
		const now = new Date();
		for (const year of new Set([new Date(+now - 3 * 864e5).getUTCFullYear(), now.getUTCFullYear()])) {
			const { data, errors } = await ask('graphql', { query: `{ user(login: "${USER}") { contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }` });
			if (!data?.user) throw new Error(errors?.[0]?.message ?? 'GitHub sent no calendar');
			const line = data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).filter((d) => d.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date));
			days[year] = pack(line.map((d) => d.contributionCount));
		}
		writeFileSync(here('days.json'), JSON.stringify(days, null, '\t') + '\n');
	} catch (e) {
		console.warn('Keeping the old calendar:', e.message);
	}
	for (const name of MODS) {
		try {
			const list = (await ask(`repos/${USER}/${name}/releases?per_page=100`)).filter((r) => !r.draft);
			mods[name] = { downloads: list.reduce((s, r) => s + r.assets.reduce((n, a) => n + a.download_count, 0), 0), releases: list.map((r) => ({ tag: r.tag_name, date: r.published_at.slice(0, 10) })) };
		} catch (e) {
			console.warn(`Keeping the old numbers for ${name}:`, e.message);
		}
	}
	writeFileSync(here('mods.json'), JSON.stringify(mods, null, '\t') + '\n');
}

const uk = (n) => n.toLocaleString('en-GB');
const long = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const contributions = Object.values(days).flatMap((y) => y.split(' ').filter(Boolean)).reduce((n, p) => n + +p.split(':').at(-1), 0);
const downloads = MODS.reduce((n, m) => n + mods[m].downloads, 0);
const [last] = MODS.flatMap((name) => mods[name].releases.map((r) => ({ name, ...r }))).sort((a, b) => b.date.localeCompare(a.date));

/** Since 29 October 2015, the day I started working on TCAdmin. */
function uptime(now = new Date()) {
	let years = now.getUTCFullYear() - 2015;
	if (now < Date.UTC(2015 + years, 9, 29)) years--;
	const rest = Math.floor((now - Date.UTC(2015 + years, 9, 29)) / 864e5);
	return `${years} years, ${rest} day${rest === 1 ? '' : 's'} since I started on TCAdmin`;
}

const rows = [
	['Uptime', uptime()],
	['Day job', '.NET at Legal & General Investment Management'],
	['Panel', 'TCAdmin, where I kickstarted version 3'],
	['Servers', 'STRP. DevOps, the police radio and the MDT'],
	['Mods', `${MODS.length} for GTA VI, ${uk(downloads)} downloads`],
	['Latest', `${last.name} ${last.tag}, ${long(last.date)}`],
	['Games', 'Squawk, air traffic control over London'],
	['Tools', 'LayerLift, flat logos into 3D prints'],
	['Languages', 'C#, C++, Rust, TypeScript, Lua, Python'],
	['Homelab', 'Proxmox, k3s, Flux'],
	['GitHub', `${uk(contributions)} contributions since 2015`]
];
for (const look of ['dark', 'light']) for (const phone of [false, true]) writeFileSync(here(`../art/x3fetch-${look}${phone ? '-phone' : ''}.svg`), draw(rows, look, phone));

// the same words for anyone who can't see the picture
const alt = `alex@x3.dev. ${rows.map(([k, v]) => `${k}: ${v}`).join('. ')}.`.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const page = readFileSync(here('../README.md'), 'utf8');
if (!/ alt="alex@[^"]*"/.test(page)) throw new Error('README.md has no x3fetch picture');
writeFileSync(here('../README.md'), page.replace(/ alt="alex@[^"]*"/, () => ` alt="${alt}"`));
