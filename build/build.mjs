// Run every day by .github/workflows/main.yml: asks GitHub for new numbers, then redraws art/ and the alt text
// in the README. Without an answer it keeps the numbers it had.
import { readFileSync, writeFileSync } from 'node:fs';
import { fetched, graph, tail, tree } from './terminal.mjs';

const USER = 'Alexr03';
const MODS = ['x3GPS', 'x3Vice', 'x3Inferno', 'x3Console', 'x3QoL', 'x3TV', 'x3CEF'];
const TOLD = [...MODS, 'LayerLift']; // whose releases go in the log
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

/** The first thing the release notes say, if they are a list. */
function headline(body) {
	for (const [, bullet] of body.replace(/\r/g, '').matchAll(/^- ((?:.+)(?:\n {2,}.+)*)/gm)) {
		const flat = bullet.replace(/\s+/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '');
		const lead = flat.match(/^\*\*(.+?)\*\*/)?.[1] ?? flat.replace(/\*+/g, '').match(/^.+?(?:[.:](?=\s|$)|$)/)?.[0] ?? '';
		const clean = lead.replace(/[.:;,]$/, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
		if (clean.includes(' ')) return clean;
	}
	return '';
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
	for (const name of TOLD) {
		try {
			const list = (await ask(`repos/${USER}/${name}/releases?per_page=100`)).filter((r) => !r.draft);
			mods[name] = { downloads: list.reduce((s, r) => s + r.assets.reduce((n, a) => n + a.download_count, 0), 0), releases: list.map((r) => ({ tag: r.tag_name, date: r.published_at.slice(0, 10), note: headline(r.body ?? '') })) };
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
/** What each year came to, week by week, up to today. */
const years = Object.keys(days).map(Number).sort((a, b) => b - a).map((year) => {
	const counts = days[year].split(' ').filter(Boolean).flatMap((p) => (p.includes(':') ? [...Array(+p.split(':')[0]).fill(0), +p.split(':')[1]] : [+p]));
	const end = Math.min(Date.UTC(year, 11, 31), Date.now());
	const weeks = Array(Math.floor((end - Date.UTC(year, 0, 1)) / 864e5 / 7) + 1).fill(0);
	counts.forEach((n, i) => (weeks[Math.min(Math.floor(i / 7), weeks.length - 1)] += n));
	return { year, weeks };
});
const got = (name) => (mods[name].downloads ? `, ${uk(mods[name].downloads)} downloads` : '');
const count = (name) => (mods[name].downloads ? uk(mods[name].downloads) : '');
const items = [
	[0, 'tcadmin', 'The panel game server hosts run their business on', 'Game server panel'],
	[1, 'v3', 'Kickstarted by me, on Blazor and .NET 10', 'Blazor, .NET 10'],
	[1, 'website', 'tcadmin.com, redone', 'tcadmin.com, redone'],
	[1, 'modules', '20 public add-ons for version 2', '20 public add-ons'],
	[0, 'strp', 'Four roleplay servers by Space Turtles', 'Four roleplay servers'],
	[1, 'radio', 'Talkgroups, private calls, GPS and a man-down alarm', 'Talkgroups, calls, GPS'],
	[1, 'mdt', 'The computer in the patrol car', 'The patrol car computer'],
	[1, 'helicam', 'Night vision, thermal and target tracking', 'Night vision, thermal'],
	[0, 'gta-vi', 'Mods, all open source', 'Mods, all open source'],
	[1, 'x3GPS', `Routes that make sense, arrows on the road${got('x3GPS')}`, count('x3GPS') && `${count('x3GPS')} downloads`],
	[1, 'x3Vice', `Mod menu and trainer${got('x3Vice')}`, 'Mod menu and trainer'],
	[1, 'x3Inferno', `Crashed planes burn for three minutes${got('x3Inferno')}`, 'Planes that burn'],
	[1, 'x3Console', `Every mod's log, live, on F8${got('x3Console')}`, 'Every log, on F8'],
	[1, 'x3QoL', 'Radio keys, a nap anywhere, first person on F5', 'Radio keys and naps'],
	[1, 'x3TV', 'Any web page on the TVs in the game', 'Web pages on the TVs'],
	[1, 'x3CEF', 'The Chromium browser underneath x3TV', 'The browser under x3TV'],
	[0, 'squawk', 'Air traffic control, with real London airports and flights', 'Air traffic control'],
	[0, 'layerlift', 'Flat logos into multi-colour 3D prints', 'Logos into 3D prints'],
	[0, 'homelab', 'Proxmox, k3s and Flux. x3.dev runs on it', 'x3.dev runs on it']
];
const log = TOLD.flatMap((name) => (mods[name]?.releases ?? []).map((r) => ({ name, ...r }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).reverse().map((r) => ({
	...r,
	date: new Date(r.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }).replace('Sept', 'Sep')
}));

// A browser starts a picture's clock when it scrolls into view, so each one only waits for what's on screen with it.
const screens = [['x3fetch', fetched, rows, 500], ['x3graph', graph, years, 2600], ['projects', tree, items, 700], ['releases', tail, log, 700]];
for (const look of ['dark', 'light']) for (const phone of [false, true]) for (const [name, make, what, wait] of screens)
	writeFileSync(here(`../art/${name}-${look}${phone ? '-phone' : ''}.svg`), make(what, look, phone, wait));

// the same words for anyone who can't see the pictures
const alts = {
	x3fetch: rows.map(([k, v]) => `${k}: ${v}`),
	x3graph: ['Contributions on GitHub', ...years.map(({ year, weeks }) => `${year}: ${uk(weeks.reduce((a, b) => a + b, 0))}`)],
	projects: items.map(([, name, words]) => `${name}: ${words}`),
	releases: log.map((r) => `${r.date}, ${r.name} ${r.tag}${r.note ? `, ${r.note}` : ''}`)
};
let page = readFileSync(here('../README.md'), 'utf8');
for (const [name, words] of Object.entries(alts)) {
	const said = words.join('. ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
	const find = new RegExp(`(<img [^>]*?alt=")[^"]*("[^>]*art/${name}-light\\.svg")`);
	if (!find.test(page)) throw new Error(`README.md has no ${name} picture`);
	page = page.replace(find, (_, a, b) => a + said + b);
}
writeFileSync(here('../README.md'), page);
