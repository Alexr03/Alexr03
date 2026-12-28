// Run every day by .github/workflows/main.yml: asks GitHub for new numbers, then redraws art/x3dev-*.svg and
// the parts of the README between the <!-- name --> marks. Without an answer it keeps what was there.
import { readFileSync, writeFileSync } from 'node:fs';
import { BUSY, hero, unpack } from './hero.mjs';

const USER = 'Alexr03';
const MODS = {
	x3GPS: 'Routes that make sense, arrows on the road',
	x3Vice: 'Mod menu and trainer, in Rust',
	x3Inferno: 'Crashed planes burn for three minutes',
	x3Console: 'Every mod’s log, live, on F8',
	x3QoL: 'Radio keys, a nap anywhere, first person on F5',
	x3TV: 'Any web page on the TVs in the game',
	x3CEF: 'The Chromium browser underneath x3TV'
};
const STORY = ['x3GPS', 'x3Vice', 'x3Inferno', 'x3Console', 'x3QoL']; // these have a page on x3.dev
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
	for (const name of Object.keys(MODS)) {
		try {
			const list = (await ask(`repos/${USER}/${name}/releases?per_page=100`)).filter((r) => !r.draft);
			mods[name] = { downloads: list.reduce((s, r) => s + r.assets.reduce((n, a) => n + a.download_count, 0), 0), releases: list.map((r) => ({ tag: r.tag_name, date: r.published_at.slice(0, 10) })) };
		} catch (e) {
			console.warn(`Keeping the old numbers for ${name}:`, e.message);
		}
	}
	writeFileSync(here('mods.json'), JSON.stringify(mods, null, '\t') + '\n');
}

for (const look of ['dark', 'light']) writeFileSync(here(`../art/x3dev-${look}.svg`), hero(days, look));

const uk = (n) => n.toLocaleString('en-GB');
const total = Object.values(mods).reduce((n, m) => n + m.downloads, 0);
const rows = Object.entries(MODS).map(([name, what]) => {
	const m = mods[name], last = m.releases[0];
	const to = STORY.includes(name) ? `https://x3.dev/${name.toLowerCase()}` : `https://github.com/${USER}/${name}`;
	return `| [**${name}**](${to}) | ${m.downloads ? uk(m.downloads) : ''} | ${last ? `[${last.tag}](https://github.com/${USER}/${name}/releases/latest)` : 'source'} | ${what} |`;
});
const said = `<sub>Drawn in my ${BUSY} busiest days on GitHub, stronger colour for busier ones. ${uk(unpack(days).reduce((a, b) => a + b, 0))} contributions since 2015.</sub>`;
const table = `There are seven of them so far, all open source, downloaded **${uk(total)}** times.\n\n| Mod | Downloads | Latest | What it does |\n| :-- | --: | :-- | :-- |\n${rows.join('\n')}`;

const log = Object.entries(mods).flatMap(([name, m]) => m.releases.map((r) => ({ name, ...r }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10).reverse();
const console_ = `\`\`\`\n${log.map((r) => `${r.date}  ${r.name.padEnd(9)}  ${r.tag} released`).join('\n')}\n> _\n\`\`\``;

let page = readFileSync(here('../README.md'), 'utf8');
for (const [mark, body] of Object.entries({ days: said, mods: table, console: console_ })) {
	const next = page.replace(new RegExp(`(<!-- ${mark} -->)[\\s\\S]*?(<!-- /${mark} -->)`), (_, a, b) => `${a}\n\n${body}\n\n${b}`);
	if (!next.includes(body)) throw new Error(`README.md has no <!-- ${mark} --> marks`);
	page = next;
}
writeFileSync(here('../README.md'), page);
