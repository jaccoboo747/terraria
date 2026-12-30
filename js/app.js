import { PHASES, STAGES, BOSSES, EVENTS, BIOMES, STRUCTURES, BUILDS, CLASS_INFO, NPC_SK, TIPS } from './guides.js';
import { SK, strip } from './sk.js';
import { NATURAL, ANY_GROUPS } from './natural.js';

const $view = document.getElementById('view');
const $q = document.getElementById('q');
const $clear = document.getElementById('clear');
const $back = document.getElementById('back');
let DB;
const itemMap = new Map(); // meno -> predmet
const mobMap = new Map();
const byResult = new Map();
const byIng = new Map();

/* ---------- pomocné ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enc = (s) => encodeURIComponent(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('tp.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tp.' + k, JSON.stringify(v)); } catch { /* súkromný režim */ } },
};
const IMG = 'https://terraria.wiki.gg/images/';
const imgTag = (file, cls = '') => `<img class="spr ${cls}" src="${IMG}${enc(file)}" alt="" loading="lazy" decoding="async">`;
const fileOf = (o) => o.img || o.n.replace(/ /g, '_') + (o.n.startsWith('Any ') ? '.gif' : '.png');
const icon = (name, cls) => { const o = itemMap.get(name) || mobMap.get(name); return o ? imgTag(fileOf(o), cls) : '<span class="spr"></span>'; };
document.addEventListener('error', (e) => { if (e.target.classList?.contains('spr')) e.target.classList.add('noimg'); }, true);

const wikiUrl = (o) => 'https://terraria.wiki.gg/wiki/' + (o.url || enc(o.n.replace(/ /g, '_')));
const linkItem = (name, label) => `<a class="ln" href="#/i/${enc(name)}">${esc(label || name)}</a>`;
const linkMob = (name, label) => (mobMap.has(name) ? `<a class="ln" href="#/m/${enc(name)}">${esc(label || name)}</a>` : esc(label || name));
const linkAny = (name, label) => {
  const m = mobMap.get(name);
  if (m && (isBoss(m) || !itemMap.has(name))) return linkMob(name, label);
  if (itemMap.has(name)) return linkItem(name, label);
  return esc(label || name);
};
const md = (s) => String(s).split(/(\[\[[^\]]+\]\])/).map((p) => {
  if (!p.startsWith('[[')) return esc(p);
  const [name, label] = p.slice(2, -2).split('|');
  return linkAny(name, label);
}).join('');

/* ---------- recepty ---------- */
const rec = (r) => ({ result: DB.items[r[0]].n, amount: r[1], station: DB.stations[r[2]], ings: r[3].map(([i, q]) => [DB.items[i].n, q]) });
const isTransmute = (r) => /Shimmer|Chlorophyte Extractinator/.test(r.station);
const stationSk = (s) => (s === 'By Hand' ? 'Rukami (priamo v inventári)' : s.replace(/ or /g, ' alebo ').replace(/ and /g, ' + ').replace(/^Shimmer Transmutation$/, 'Shimmer premena'));
const recipesFor = (name) => byResult.get(name) || [];

function stationItems(station) {
  return station.split(/ or | and /).map((p) => p.replace(/^Placed /, '').trim()).filter((p) => itemMap.has(p));
}

/* Recept, ktorý len "rozoberá" späť (napr. Wood z Wood Platform), do stromu nepatrí. */
// z dvojice „tam a späť“ je rozoberaním ten smer, ktorý dáva menší výnos (4 steny → 1 blok)
const isReverse = (r) => r.ings.some(([ing, q]) => recipesFor(ing).some((x) => !isTransmute(x)
  && x.ings.some(([n, p]) => n === r.result && r.amount / q <= x.amount / p)));
function mainRecipe(name, path) {
  if (NATURAL[name]) return null;
  const ok = recipesFor(name).filter((r) => !isTransmute(r) && !r.ings.some(([n]) => path.has(n)) && !isReverse(r));
  return ok.find((r) => !r.station.includes('Ecto Mist')) || ok[0] || null;
}

function shortHint(name) {
  if (ANY_GROUPS[name]) return 'hociktorý: ' + ANY_GROUPS[name].join(', ');
  if (name.startsWith('Any ')) return 'hociktorý predmet z tejto skupiny';
  if (NATURAL[name]) return NATURAL[name];
  const it = itemMap.get(name);
  if (!it) return '';
  const r = mainRecipe(name, new Set([name]));
  if (r) return 'vyrobíš: ' + stationSk(r.station);
  if (it.shop) return `kúpiš: ${it.shop[0][0]} (${it.shop[0][1]})`;
  // mimikovia a debny sú až náhradný zdroj – truhlica je praktickejšia rada
  const common = it.drop?.filter(([who, , , note]) => !/Mimic|Crate/.test(who) && !note?.includes('nesie v sebe'));
  if (it.chest && !common?.length) return 'truhlica: ' + it.chest[0][0];
  if (it.drop) { const d = (common?.length ? common : it.drop)[0]; if (d[3]?.includes('nesie v sebe')) return 'môže ho mať v sebe slime'; return `${/Chest|Crate/.test(d[0]) ? 'nájdeš v' : 'padá z'}: ${d[0]} ${d[1] || ''}${it.drop.length > 1 ? ` +${it.drop.length - 1}` : ''}`; }
  if (it.chest) return 'truhlica: ' + it.chest[0][0];
  if (/ Banner$/.test(name)) return 'za 50 zabitých nepriateľov daného druhu';
  if (/Music Box/.test(name)) return 'nahraj hudbu prázdnou Music Box';
  if (recipesFor(name).some((x) => x.station.includes('Shimmer'))) return 'premena v Shimmeri';
  return 'pozri detail';
}

const ingRow = (name, qty, extra = '') => `
  <a class="row" href="#/i/${enc(name)}" title="${esc(shortHint(name))}">
    ${icon(name)}<span class="grow"><b>${esc(name)}</b><small>${esc(shortHint(name))}</small></span>
    ${qty ? `<span class="qty">${qty}×</span>` : ''}${extra}
  </a>`;

const recipeCard = (r, showResult) => `
  <div class="card recipe">
    <div class="station">⚒️ ${esc(stationSk(r.station))}
      ${stationItems(r.station).map((s) => `<a class="chip" href="#/i/${enc(s)}">${icon(s, 'mini')} ${esc(s)}</a>`).join('')}</div>
    ${showResult ? ingRow(r.result, r.amount > 1 ? r.amount : 0) + '<div class="sep">z čoho:</div>' : (r.amount > 1 ? `<div class="sep">Dostaneš ${r.amount} ks z:</div>` : '')}
    ${r.ings.map(([n, q]) => ingRow(n, q)).join('')}
  </div>`;

/* Rozloží predmet na základné suroviny. */
function expand(name, qty, path, acc, depth = 0) {
  // „Any Iron Bar“ rozložíme podľa prvej možnosti (Iron Bar), drevo a kameň ostanú ako skupina
  const first = ANY_GROUPS[name]?.[0];
  if (first && mainRecipe(first, new Set([...path, first]))) return expand(first, qty, path, acc, depth);
  const r = depth < 12 ? mainRecipe(name, new Set([...path, name])) : null;
  if (!r) { acc.base.set(name, (acc.base.get(name) || 0) + qty); return { name, qty }; }
  const times = Math.ceil(qty / r.amount);
  stationItems(r.station).slice(0, 1).forEach((s) => acc.stations.add(s));
  if (/Altar/.test(r.station)) acc.altar = true;
  const next = new Set([...path, name]);
  return { name, qty, station: r.station, kids: r.ings.map(([n, q]) => expand(n, q * times, next, acc, depth + 1)) };
}
const newAcc = () => ({ base: new Map(), stations: new Set(), altar: false });
const treeHtml = (node, depth = 0) => {
  const head = `${icon(node.name, 'mini')}<span class="grow">${linkItem(node.name)} <small>${esc(node.kids ? stationSk(node.station) : shortHint(node.name))}</small></span><span class="qty">${node.qty}×</span>`;
  if (!node.kids) return `<div class="leaf">${head}</div>`;
  return `<details ${depth < 2 ? 'open' : ''}><summary>${head}</summary><div class="kids">${node.kids.map((k) => treeHtml(k, depth + 1)).join('')}</div></details>`;
};

/* ---------- kategórie ---------- */
const CATS = [
  ['all', 'Všetko'], ['weapon', 'Zbrane'], ['armor', 'Brnenie'], ['acc', 'Doplnky'], ['tool', 'Nástroje'], ['potion', 'Elixíry a jedlo'],
  ['ammo', 'Munícia'], ['material', 'Suroviny'], ['block', 'Bloky a steny'], ['furn', 'Nábytok'], ['other', 'Ostatné'],
];
function category(it) {
  const t = (it.t || []).join(' ');
  const n = it.n;
  if (it.s?.pick || it.s?.axe || it.s?.hammer || it.s?.fish || /Tool/.test(t) || /(Pickaxe|Hamaxe|Drill|Chainsaw|Fishing Pole|Fishing Rod|Hook)$/.test(n)) return 'tool';
  if (/Ammunition/.test(t) || /(Arrow|Bullet|Dart|Rocket)$/.test(n)) return 'ammo';
  if (/Armor/.test(t) || /(Helmet|Breastplate|Chainmail|Greaves|Leggings|Headgear|Mask|Hood|Plate Mail)$/.test(n)) return /Vanity/.test(t) && !it.s?.def ? 'other' : 'armor';
  if (/Accessory/.test(t) || /(Wings|Boots|Emblem|Shield)$/.test(n)) return 'acc';
  if (/Weapon/.test(t) || it.s?.dmg || /(Sword|Bow|Staff|Repeater|Gun|Yoyo|Spear)$/.test(n)) return 'weapon';
  if (/Potion|Food|Flask/.test(t) || /(Potion|Flask)$/.test(n)) return 'potion';
  if (/Furniture|Crafting station|Light source/.test(t) || /(Chair|Table|Door|Lamp|Lantern|Candle|Chandelier|Bed|Bathtub|Sofa|Bookcase|Clock|Dresser|Piano|Sink|Toilet|Bench|Chest|Candelabra|Banner|Statue|Painting|Music Box|Trophy|Relic)$/.test(n)) return 'furn';
  if (/Block|Wall|Brick|Platform/.test(t) || /(Block|Wall|Brick|Platform|Wallpaper|Slab)$/.test(n)) return 'block';
  if (byIng.has(n)) return 'material';
  return 'other';
}

/* ---------- vyhľadávanie ---------- */
function makeHay(name, extra = '') {
  const words = strip(name).split(/[\s()-]+/).filter(Boolean);
  return { name: strip(name), words, sk: (words.map((w) => SK.get(w) || SK.get(w.replace(/s$/, '')) || '').join(' ') + ' ' + strip(extra)).split(/\s+/).filter(Boolean) };
}
/* slovenské koncovky: "krompace", "mecom" -> porovnávame kmeň */
const stem = (t) => (t.length > 4 ? t.slice(0, t.length - (t.length > 6 ? 2 : 1)) : t);
/* „mec“ je slovenské slovo (meč), nemá preto vyhrať začiatok anglického „Mechanical“ */
const SK_WORDS = new Set([...SK.values()].flatMap((v) => v.split(/\s+/)));
function score(hay, q, tokens) {
  if (hay.name === q) return 1000;
  let s = SK_WORDS.has(q) && !hay.words.includes(q) ? 0 : hay.name.startsWith(q) ? 300 : hay.name.includes(q) ? 150 : 0;
  for (const t of tokens) {
    if (hay.words.includes(t)) s += 40;
    else if (SK_WORDS.has(t) && hay.sk.includes(t)) s += 200;
    else if (hay.words.some((w) => w.startsWith(t))) s += SK_WORDS.has(t) ? 5 : 25;
    else if (hay.name.includes(t) && t.length > 2) s += 10;
    else if (hay.sk.includes(t)) s += 30;
    else if (hay.sk.some((w) => w.startsWith(stem(t)))) s += 18;
    else return 0;
  }
  return s - hay.name.length / 40;
}
let INDEX;
function buildIndex() {
  const bossNames = new Set(BOSSES.map((b) => b.name));
  INDEX = [
    ...DB.items.filter((i) => i.id).map((i) => ({ kind: 'item', name: i.n, boost: -i.id / 1000, hay: makeHay(i.n) })),
    ...DB.mobs.map((m) => ({ kind: 'mob', name: m.n, boost: bossNames.has(m.n) ? 50 : 0, hay: makeHay(m.n, NPC_SK[m.n] ? 'npc obyvatel' : isBoss(m) ? 'boss' : '') })),
  ];
  const guides = [
    ...STAGES.map((s) => ['#/stage/' + s.id, s.icon, s.title, s.goal + ' ' + s.steps.join(' ') + ' ' + (s.tips || '')]),
    ...BOSSES.map((b) => ['#/m/' + enc(b.name), '👑', 'Boss: ' + (b.title || b.name), b.summon + ' ' + b.tips.join(' ')]),
    ...EVENTS.map((e) => ['#/events', e.icon, 'Udalosť: ' + e.name, e.when + ' ' + e.body]),
    ...BIOMES.map((b) => ['#/world/biomes', b.icon, 'Biom: ' + b.sk + ' (' + b.name + ')', b.find + ' ' + b.danger]),
    ...STRUCTURES.map((s) => ['#/world/structures', s.icon, s.title, s.body]),
    ...BUILDS.map((b) => ['#/build/' + b.id, b.icon, 'Stavba: ' + b.title, b.intro + ' ' + b.rules.join(' ')]),
    ...TIPS.map((t) => ['#/tips', t.icon, t.title, t.items.join(' ')]),
  ];
  INDEX.guides = guides.map(([url, ic, title, text]) => ({ url, ic, title, text: strip(title + ' ' + text.replace(/\[\[|\]\]/g, ' ')), t: strip(title) }));
}
function search(query) {
  const q = strip(query).trim();
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return { items: [], mobs: [], guides: [] };
  const hits = INDEX.map((e) => [score(e.hay, q, tokens), e]).filter(([s]) => s > 0).sort((a, b) => b[0] + (b[1].boost || 0) - a[0] - (a[1].boost || 0));
  const guides = INDEX.guides.map((g) => [tokens.every((t) => g.text.includes(stem(t))) ? (tokens.every((t) => g.t.split(/[^a-z0-9]+/).includes(t)) ? 3 : tokens.every((t) => g.t.includes(stem(t))) ? 2 : 1) : 0, g])
    .filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, g]) => g);
  return { items: hits.filter(([, e]) => e.kind === 'item').map(([, e]) => e.name), mobs: hits.filter(([, e]) => e.kind === 'mob').map(([, e]) => e.name), guides };
}

/* ---------- moby ---------- */
const isBoss = (m) => m.type.some((t) => /boss/i.test(t));
const isTown = (m) => Boolean(NPC_SK[m.n]) || m.type.some((t) => /^(Town )?NPC$|Town/i.test(t));
const isCritter = (m) => m.type.some((t) => /critter/i.test(t));
const mobKind = (m) => (isBoss(m) ? 'boss' : isTown(m) ? 'town' : isCritter(m) ? 'critter' : 'enemy');
const ENV_SK = { Surface: 'povrch', Night: 'noc', Day: 'deň', Underground: 'podzemie', Cavern: 'jaskyne', Forest: 'les', Desert: 'púšť', Jungle: 'džungľa', Ocean: 'oceán', Dungeon: 'Dungeon', 'Dungeon entrance': 'vchod do Dungeonu', Space: 'obloha', Rain: 'dážď', Graveyard: 'cintorín', Meteorite: 'meteorit', Aether: 'Aether', Blizzard: 'snehová búrka', Sandstorm: 'piesočná búrka', 'Windy Day': 'veterný deň', 'Full Moon': 'spln', Starfall: 'padanie hviezd', 'Living Tree': 'živý strom', 'Valid house': 'v dome', 'The Corruption': 'Corruption', 'The Crimson': 'Crimson', 'The Hallow': 'Hallow', 'The Underworld': 'peklo', 'Underground Corruption': 'podzemný Corruption', 'Underground Crimson': 'podzemný Crimson', 'Underground Hallow': 'podzemný Hallow', 'Underground Jungle': 'podzemná džungľa', 'Underground Desert': 'podzemná púšť', 'Snow biome': 'sneh', 'Ice biome': 'ľadové jaskyne', 'Glowing Mushroom biome': 'hríbový biom', 'Spider Nest': 'pavúčie hniezdo', 'Bee Hive': 'včelí úľ', 'Jungle Temple': 'chrám v džungli', 'Marble Cave': 'mramorová jaskyňa', 'Granite Cave': 'žulová jaskyňa', 'Lunar Events': 'lunárne udalosti' };
const envSk = (e) => e.split(/\s*([,+])\s*/).map((p) => (p === ',' ? ', ' : p === '+' ? ' + ' : ENV_SK[p] || p)).join('');
const ENV_FILTERS = [['', 'Všade'], ['Forest|Surface', 'Povrch'], ['Night', 'Noc'], ['Underground|Cavern', 'Podzemie'], ['Desert', 'Púšť'], ['Snow|Ice|Blizzard', 'Sneh'], ['Jungle', 'Džungľa'], ['Ocean', 'Oceán'], ['Corruption', 'Skaza'], ['Crimson', 'Karmín'], ['Hallow', 'Hallow'], ['Dungeon', 'Dungeon'], ['Underworld', 'Peklo'], ['Hardmode', 'Hardmode']];
const mobRow = (name) => {
  const m = mobMap.get(name);
  const sub = [m.env && envSk(m.env), m.hp && `❤️ ${m.hp}`, m.dmg && `⚔️ ${m.dmg}`].filter(Boolean).join(' · ') || NPC_SK[name] || m.type.join(', ');
  return `<a class="row" href="#/m/${enc(name)}">${imgTag(fileOf(m))}<span class="grow"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="go">›</span></a>`;
};
const itemRow = (name) => ingRow(name, 0, '<span class="go">›</span>');

/* zoznam po dávkach */
function lazyList(container, names, rowFn) {
  let n = 0;
  const more = document.createElement('button');
  more.className = 'btn wide';
  const add = () => {
    more.remove();
    container.insertAdjacentHTML('beforeend', names.slice(n, n + 60).map(rowFn).join(''));
    n += 60;
    if (n < names.length) { more.textContent = `Zobraziť ďalšie (${names.length - n})`; container.append(more); }
  };
  more.onclick = add;
  if (!names.length) container.innerHTML = '<p class="empty">Nič sa nenašlo.</p>';
  else add();
}

/* ---------- výbava tried ---------- */
const CAT = { Weapons: 'Zbrane', 'Single-Target Weapons': 'Zbrane na jeden cieľ (bossovia)', 'Crowd-Control Weapons': 'Zbrane na davy', 'Support Weapons': 'Podporné zbrane', Armor: 'Brnenie', Accessories: 'Doplnky', 'Mobility Accessories': 'Doplnky – pohyb', 'Survivability Accessories': 'Doplnky – prežitie', 'Offensive Accessories': 'Doplnky – útok', Ammunition: 'Munícia', 'Single-Target Ammunition': 'Munícia na jeden cieľ', 'Crowd-Control Ammunition': 'Munícia na davy', 'Infinite Ammo': 'Nekonečná munícia', Minions: 'Miniony', Sentries: 'Vežičky', Whips: 'Biče', 'Hybrid Mage Summoner': 'Kombinácia mág + vyvolávač', 'Buffs/Potions': 'Buffy a elixíry', 'Potions/Buffs': 'Buffy a elixíry', 'Buffs/Potions/Flasks': 'Buffy, elixíry, flakóny', 'Helpful Buffs': 'Užitočné buffy', Mounts: 'Jazdecké zvieratá', 'Permanent Upgrades': 'Trvalé vylepšenia', 'Support Tools': 'Pomocné predmety', 'Portable storage items': 'Prenosné úložisko', 'Movement tools': 'Pohyb', 'Informational items': 'Informačné predmety', 'Coin gain': 'Zarábanie peňazí', Gardening: 'Záhradníčenie', 'Vanity items': 'Vzhľad', Music: 'Hudba', Hooks: 'Háky', 'Against NPCs': 'Proti NPC', 'Arena Preparation': 'Príprava arény', Catching: 'Chytanie', Fishing: 'Rybárčenie', Tools: 'Nástroje', 'Light Pets': 'Svietiaci miláčikovia', Minecarts: 'Vozíky' };
const ORE = '(Copper|Tin|Iron|Lead|Silver|Tungsten|Gold|Platinum)';
const WOODS = '(Wooden|Boreal Wood|Rich Mahogany|Ebonwood|Shadewood|Pearlwood|Palm Wood|Ash Wood)';
const GEMS = '(Amethyst|Topaz|Sapphire|Emerald|Ruby|Diamond|Amber)';
const GEAR_GROUPS = { 'Ore Bows': `^${ORE} Bow$`, 'Ore Swords': `^${ORE} Broadsword$`, 'Wooden Swords': `^${WOODS} Sword$`, 'Wooden Bows': `^${WOODS} Bow$`, 'Wooden armor': '^Wood (Helmet|Breastplate|Greaves)$', 'Gem staves': `^${GEMS} Staff$`, 'Gem robes': `^${GEMS} Robe$`, 'Gem Hooks': `^${GEMS} Hook$`, Phaseblades: ' Phaseblade$', Phasesabers: ' Phasesaber$', Repeaters: ' Repeater$', Emblems: ' Emblem$', Counterweights: ' Counterweight$' };
function groupMembers(n) {
  let re = GEAR_GROUPS[n];
  const armor = n.match(/^(.+) armor$/);
  if (!re && armor) re = `^${armor[1]} `;
  if (!re) return [];
  return DB.items.filter((i) => i.id && new RegExp(re).test(i.n) && (!armor || category(i) === 'armor')).map((i) => i.n);
}
function gearRow(n, best) {
  const mark = best ? '<span>⭐</span>' : '<span class="go">›</span>';
  const one = [n, n.replace(/s$/, ''), n.replace(/es$/, '')].find((x) => itemMap.has(x));
  if (one) return ingRow(one, 0, mark);
  const members = groupMembers(n);
  if (members.length) return `<details class="group"><summary class="row">${icon(members[0])}<span class="grow"><b>${esc(n)}</b><small>${members.length} predmetov – ťukni</small></span>${best ? '<span>⭐</span>' : '<span class="go">▾</span>'}</summary><div class="list">${members.map(itemRow).join('')}</div></details>`;
  return `<a class="row" href="https://terraria.wiki.gg/wiki/${enc(n.replace(/ /g, '_'))}" target="_blank" rel="noopener"><span class="spr"></span><span class="grow"><b>${esc(n)}</b><small>otvorí wiki ↗</small></span>${best ? '<span>⭐</span>' : ''}</a>`;
}

/* ---------- pohľady ---------- */
const tile = (href, ic, title, sub) => `<a class="tile" href="${href}"><span class="ti">${ic}</span><b>${title}</b><small>${sub}</small></a>`;
const tabs = (base, list, active) => `<div class="tabs">${list.map(([id, label]) => `<a class="${id === active ? 'on' : ''}" href="${base}${id}" data-replace>${label}</a>`).join('')}</div>`;

function nextStage() {
  const done = store.get('done', {});
  return STAGES.find((s) => s.steps.some((_, i) => !done[s.id]?.[i])) || STAGES.at(-1);
}

const views = {
  home() {
    const s = nextStage();
    const recent = store.get('recent', []).filter((n) => itemMap.has(n)).slice(0, 5);
    return `
      <a class="hero" href="#/stage/${s.id}"><small>Pokračuj tu</small><b>${s.icon} ${esc(s.title)}</b><span>${esc(s.goal)}</span></a>
      <div class="tiles">
        ${tile('#/progress', '🧭', 'Postup hrou', 'od nuly po Moon Lorda')}
        ${tile('#/items', '⚒️', 'Recepty', `${DB.items.filter((i) => i.id).length} predmetov`)}
        ${tile('#/bosses', '👑', 'Bossovia', 'privolanie a taktika')}
        ${tile('#/mobs', '👾', 'Moby a NPC', 'život, útok, dropy')}
        ${tile('#/classes', '⚔️', 'Výbava', 'podľa triedy a fázy')}
        ${tile('#/world/builds', '🏠', 'Stavby', 'domy, arény, farmy')}
        ${tile('#/world/biomes', '🌍', 'Biomy', 'a štruktúry')}
        ${tile('#/events', '🎃', 'Udalosti', 'invázie a mesiace')}
        ${tile('#/tips', '💡', 'Tipy', 'ovládanie, buffy, co-op')}
        ${tile('#/goals', '⭐', 'Moje ciele', `${store.get('goals', []).length} predmetov`)}
      </div>
      ${recent.length ? `<h3>Naposledy otvorené</h3><div class="list">${recent.map(itemRow).join('')}</div>` : ''}
      <p class="muted center">Tip: v menu prehliadača daj „Pridať na plochu“ a máš to ako appku.<br>
      Verzia hry ${esc(DB.version)} · dáta z ${esc(DB.built)} · <a href="#/about">zdroje</a></p>`;
  },

  progress() {
    const done = store.get('done', {});
    return `<h2>Postup hrou</h2>${PHASES.map((p) => `<h3>${p.title} <small>${p.sub}</small></h3><div class="list">${STAGES.filter((s) => s.phase === p.id).map((s) => {
      const n = s.steps.filter((_, i) => done[s.id]?.[i]).length;
      return `<a class="row ${n === s.steps.length ? 'done' : ''}" href="#/stage/${s.id}"><span class="em">${s.icon}</span><span class="grow"><b>${esc(s.title)}</b><small>${esc(s.goal)}</small><span class="bar"><i style="width:${(n / s.steps.length) * 100}%"></i></span></span><span class="qty">${n}/${s.steps.length}</span></a>`;
    }).join('')}</div>`).join('')}`;
  },

  stage(id) {
    const i = Math.max(0, STAGES.findIndex((s) => s.id === id));
    const s = STAGES[i];
    const done = store.get('done', {})[s.id] || {};
    return `<h2>${s.icon} ${esc(s.title)}</h2><p class="lead">${esc(s.goal)}</p>
      <div class="list">${s.steps.map((t, k) => `<label class="check"><input type="checkbox" data-stage="${s.id}" data-i="${k}" ${done[k] ? 'checked' : ''}><span>${md(t)}</span></label>`).join('')}</div>
      ${s.tips ? `<div class="note">💡 ${md(s.tips)}</div>` : ''}
      <div class="pager">${i > 0 ? `<a class="btn" href="#/stage/${STAGES[i - 1].id}" data-replace>‹ Späť</a>` : '<span></span>'}${i < STAGES.length - 1 ? `<a class="btn primary" href="#/stage/${STAGES[i + 1].id}" data-replace>Ďalej ›</a>` : ''}</div>`;
  },

  bosses() {
    return `<h2>Bossovia</h2><p class="muted">V odporúčanom poradí.</p>${PHASES.map((p) => `<h3>${p.title}</h3><div class="list">${BOSSES.filter((b) => b.stage === p.id).map((b) => {
      const m = mobMap.get(b.name);
      return `<a class="row" href="#/m/${enc(b.name)}">${m ? imgTag(fileOf(m), 'big') : ''}<span class="grow"><b>${esc(b.title || b.name)}</b><small>${b.opt ? 'nepovinný' : 'hlavný'}${m?.hp ? ` · ❤️ ${esc(m.hp)}` : ''}</small></span><span class="go">›</span></a>`;
    }).join('')}</div>`).join('')}`;
  },

  events() {
    return `<h2>Udalosti</h2>${EVENTS.map((e) => `<div class="card"><h4>${e.icon} ${esc(e.name)}</h4><p><b>Kedy:</b> ${md(e.when)}</p><p>${md(e.body)}</p></div>`).join('')}`;
  },

  tips() {
    return `<h2>Tipy</h2>${TIPS.map((t) => `<div class="card"><h4>${t.icon} ${esc(t.title)}</h4><ul>${t.items.map((x) => `<li>${md(x)}</li>`).join('')}</ul></div>`).join('')}`;
  },

  world(tab = 'biomes') {
    const head = tabs('#/world/', [['biomes', 'Biomy'], ['structures', 'Štruktúry'], ['builds', 'Stavby'], ['npc', 'NPC']], tab);
    if (tab === 'biomes') return head + BIOMES.map((b) => `<div class="card"><h4>${b.icon} ${esc(b.sk)} <small>${esc(b.name)}</small></h4><p><b>Nájdeš:</b> ${md(b.find)}</p><p><b>Pozor:</b> ${md(b.danger)}</p></div>`).join('');
    if (tab === 'structures') return head + STRUCTURES.map((s) => `<div class="card"><h4>${s.icon} ${esc(s.title)}</h4><p>${md(s.body)}</p></div>`).join('');
    if (tab === 'npc') {
      return head + `<p class="muted">Ako dostať obyvateľov. Šťastné NPC (správny biom a susedia) predávajú lacnejšie.</p><div class="list">${Object.entries(NPC_SK).map(([n, how]) => {
        const m = mobMap.get(n);
        return `<a class="row" href="#/m/${enc(n)}">${m ? imgTag(fileOf(m)) : '<span class="spr"></span>'}<span class="grow"><b>${esc(n)}</b><small>${esc(how)}</small></span><span class="go">›</span></a>`;
      }).join('')}</div>`;
    }
    return head + `<div class="list">${BUILDS.map((b) => `<a class="row" href="#/build/${b.id}"><span class="em">${b.icon}</span><span class="grow"><b>${esc(b.title)}</b><small>${esc(b.intro)}</small></span><span class="go">›</span></a>`).join('')}</div>`;
  },

  build(id) {
    const b = BUILDS.find((x) => x.id === id) || BUILDS[0];
    const legend = { B: 'blok', '.': 'stena v pozadí', D: 'dvere', P: 'platforma', T: 'stôl', C: 'stolička', L: 'fakľa', H: 'ohnisko', '~': 'voda' };
    const used = [...new Set(b.grid.join(''))].filter((c) => legend[c]);
    const cls = { B: 'B', '.': 'w', D: 'D', P: 'P', T: 'T', C: 'C', L: 'L', H: 'H', E: 'E', '~': 'W' };
    return `<h2>${b.icon} ${esc(b.title)}</h2><p class="lead">${md(b.intro)}</p>
      <div class="plan" style="grid-template-columns:repeat(${b.grid[0].length},1fr);max-width:${b.grid[0].length * 26}px">${b.grid.join('').split('').map((c) => `<i class="g-${cls[c]}"></i>`).join('')}</div>
      <div class="legend">${used.map((c) => `<span><i class="g-${cls[c]}"></i>${legend[c]}</span>`).join('')}</div>
      <div class="card"><ul>${b.rules.map((r) => `<li>${md(r)}</li>`).join('')}</ul></div>`;
  },

  classes(cls = 'Melee', phaseIdx = '0') {
    if (!CLASS_INFO[cls]) cls = 'Melee';
    const mine = DB.classes.filter((c) => c.cls === cls);
    const p = Math.min(Number(phaseIdx) || 0, mine.length - 1);
    const card = mine[p];
    const head = tabs('#/classes/', Object.entries(CLASS_INFO).map(([k, v]) => [k, v.icon + ' ' + v.sk.split(' ')[0]]), cls);
    if (!card) return head + '<p class="empty">Bez dát.</p>';
    const PH = { 'Gearing up': 'Úplný začiatok', 'Pre-bosses': 'Pred bossmi', 'Pre-Skeletron': 'Pred Skeletronom', 'Pre-Wall of Flesh': 'Pred Wall of Flesh', 'Gearing up in Hardmode': 'Štart Hardmode', 'Pre-all mechanical bosses': 'Pred mechmi', 'Pre-Plantera': 'Pred Planterou', 'Pre-Golem': 'Pred Golemom', 'Pre-Lunatic Cultist': 'Pred kultistom', 'Pre-Moon Lord': 'Pred Moon Lordom', Endgame: 'Po Moon Lordovi' };
    return head + `<p class="lead">${esc(CLASS_INFO[cls].desc)}</p>
      <select class="select" data-phase="${cls}">${mine.map((c, i) => `<option value="${i}" ${i === p ? 'selected' : ''}>${esc(PH[c.phase] || c.phase)}</option>`).join('')}</select>
      <p class="muted">⭐ = najlepšia voľba v tejto fáze</p>
      ${card.cats.map(([title, list]) => `<h3>${esc(CAT[title] || title)}</h3><div class="list">${[...list].sort((a, b) => b[1] - a[1]).map(([n, best]) => gearRow(n, best)).join('')}</div>`).join('')}`;
  },

  items(cat = 'all') {
    return { html: `<h2>Predmety a recepty</h2><div class="tabs scroll">${CATS.map(([k, v]) => `<a class="${k === cat ? 'on' : ''}" href="#/items/${k}" data-replace>${v}</a>`).join('')}</div><div class="list" id="lz"></div>`,
      after: () => lazyList(document.getElementById('lz'), DB.items.filter((i) => i.id && (cat === 'all' || category(i) === cat)).map((i) => i.n), itemRow) };
  },

  i(name) {
    const it = itemMap.get(name);
    if (!it) return `<p class="empty">Predmet „${esc(name)}“ nepoznám.</p>`;
    store.set('recent', [name, ...store.get('recent', []).filter((n) => n !== name)].slice(0, 8));
    const all = recipesFor(name);
    const craft = all.filter((r) => !isTransmute(r));
    const other = all.filter(isTransmute);
    const uses = byIng.get(name) || [];
    const goal = store.get('goals', []).includes(name);
    const s = it.s || {};
    const STAT = [['dmg', 'Poškodenie'], ['def', 'Obrana'], ['crit', 'Kritický zásah'], ['kb', 'Odhodenie'], ['mana', 'Mana'], ['use', 'Rýchlosť (use time)'], ['pick', 'Sila krompáča'], ['axe', 'Sila sekery'], ['hammer', 'Sila kladiva'], ['fish', 'Sila rybárenia'], ['bait', 'Sila návnady'], ['buy', 'Kúpna cena'], ['sell', 'Predajná cena']];
    const stats = STAT.filter(([k]) => s[k]);
    const acc = newAcc();
    const tree = mainRecipe(name, new Set([name])) ? expand(name, 1, new Set(), acc) : null;
    const deep = tree?.kids.some((k) => k.kids);
    const nat = NATURAL[name];
    const got = name.startsWith('Any ') || nat || it.drop || it.shop || it.chest || craft.length || other.length || / Banner$|Music Box/.test(name);
    return `
      <div class="head">${imgTag(fileOf(it), 'huge')}<div class="grow"><h2>${esc(name)}</h2>
        <div>${(it.t || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}${s.rare ? `<span class="tag">vzácnosť ${esc(s.rare)}</span>` : ''}</div></div></div>
      <div class="actions"><button class="btn ${goal ? 'primary' : ''}" data-goal="${esc(name)}">${goal ? '⭐ V cieľoch' : '☆ Pridať do cieľov'}</button><button class="btn" data-share="${esc(name)}">📤 Poslať</button></div>
      ${s.tt ? `<div class="note">„${esc(s.tt)}“</div>` : ''}
      ${ANY_GROUPS[name] ? `<div class="card">Hociktorý z: ${ANY_GROUPS[name].map((n) => linkItem(n)).join(', ')}</div>` : ''}

      <h3>Ako to získať</h3>
      ${nat ? `<div class="card">🌍 ${esc(nat)}</div>` : ''}
      ${craft.map((r) => recipeCard(r)).join('')}
      ${it.shop ? `<div class="card"><h4>🪙 Kúpiš u NPC</h4>${it.shop.map(([who, price, cond]) => `<p>${linkMob(who)} – <b>${esc(price)}</b>${cond ? `<br><small>${esc(cond)}</small>` : ''}</p>`).join('')}</div>` : ''}
      ${it.drop ? `<div class="card"><h4>💀 Padá z / nájdeš v</h4>${it.drop.slice(0, 40).map(([who, rate, qty, note]) => `<div class="drop"><span>${linkAny(who)}${note ? ` <small>(${esc(note)})</small>` : ''}</span><span>${qty && qty !== '1' ? esc(qty) + '× · ' : ''}<b>${esc(rate)}</b></span></div>`).join('')}</div>` : ''}
      ${it.chest ? `<div class="card"><h4>🧰 V truhliciach</h4>${it.chest.map(([place, chance]) => `<div class="drop"><span>${esc(place)}</span><b>${esc(chance)}</b></div>`).join('')}</div>` : ''}
      ${other.length ? `<details class="more"><summary>✨ Shimmer a premeny (${other.length})</summary>${other.map((r) => recipeCard(r)).join('')}</details>` : ''}
      ${/ Banner$/.test(name) ? '<div class="card">🚩 Banner dostaneš za každých 50 zabitých nepriateľov daného druhu.</div>' : ''}
      ${got ? '' : `<div class="card">Tu nemám presný zdroj – pozri <a class="ln" href="${esc(wikiUrl(it))}" target="_blank" rel="noopener">stránku na wiki</a>.</div>`}

      ${deep ? `<h3>Celý postup od základov</h3><div class="card tree">${treeHtml(tree)}</div>
        <div class="card"><h4>🎒 Treba nazbierať</h4>${[...acc.base].map(([n, q]) => ingRow(n, q)).join('')}
        ${acc.stations.size ? `<p><b>Stanice:</b> ${[...acc.stations].map((x) => linkItem(x)).join(', ')}${acc.altar ? ', démonský/karmínový oltár' : ''}</p>` : ''}</div>` : ''}

      ${stats.length ? `<h3>Vlastnosti</h3><div class="card">${stats.map(([k, label]) => `<div class="drop"><span>${label}</span><b>${esc(s[k])}</b></div>`).join('')}</div>` : ''}
      ${uses.length ? `<details class="more"><summary>🔧 Vyrába sa z toho (${uses.length})</summary><div class="list">${uses.slice(0, 200).map((r) => ingRow(r.result, 0, '<span class="go">›</span>')).join('')}</div></details>` : ''}
      ${it.d ? `<details class="more"><summary>📖 Popis z wiki (anglicky)</summary><div class="card">${esc(it.d)}</div></details>` : ''}
      <p class="center"><a class="ln" href="${esc(wikiUrl(it))}" target="_blank" rel="noopener">Otvoriť na oficiálnej wiki ↗</a></p>`;
  },

  mobs(kind = 'enemy', env = '') {
    const list = DB.mobs.filter((m) => mobKind(m) === kind && (!env || new RegExp(env).test(m.env)));
    return { html: `<h2>Moby a NPC</h2>${tabs('#/mobs/', [['enemy', 'Nepriatelia'], ['boss', 'Bossovia'], ['town', 'NPC'], ['critter', 'Zvieratká']], kind)}
      ${kind === 'enemy' ? `<div class="tabs scroll small">${ENV_FILTERS.map(([v, l]) => `<a class="${v === env ? 'on' : ''}" href="#/mobs/enemy/${enc(v)}" data-replace>${l}</a>`).join('')}</div>` : ''}
      <div class="list" id="lz"></div>`,
    after: () => lazyList(document.getElementById('lz'), list.map((m) => m.n).sort(), mobRow) };
  },

  m(name) {
    const m = mobMap.get(name);
    const b = BOSSES.find((x) => x.name === name || x.title === name);
    if (!m && !b) return `<p class="empty">„${esc(name)}“ nepoznám.</p>`;
    const stats = m ? [['❤️ Život', m.hp], ['⚔️ Útok', m.dmg], ['🛡️ Obrana', m.def], ['↩️ Odolnosť voči odhodeniu', m.kb]].filter(([, v]) => v) : [];
    return `
      <div class="head">${m ? imgTag(fileOf(m), 'huge') : ''}<div class="grow"><h2>${esc(b?.title || name)}</h2><div>${(m?.type || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></div></div>
      ${NPC_SK[name] ? `<div class="note">🏠 <b>Kedy príde:</b> ${esc(NPC_SK[name])}</div>` : ''}
      ${b ? `<div class="card"><h4>📣 Ako ho privolať</h4><p>${md(b.summon)}</p><h4>🧰 Príprava</h4><p>${md(b.prep)}</p><h4>🎯 Taktika</h4><ul>${b.tips.map((t) => `<li>${md(t)}</li>`).join('')}</ul></div>` : ''}
      ${m?.env ? `<p><b>Kde:</b> ${esc(envSk(m.env))}</p>` : ''}
      ${stats.length ? `<div class="card">${stats.map(([k, v]) => `<div class="drop"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}<small>Hodnoty pre Classic. V Expert/Master sú vyššie.</small></div>` : ''}
      ${m?.drops.length ? `<h3>Čo z neho padá</h3><div class="list">${m.drops.map(([item, qty, rate, note]) => (itemMap.has(item)
        ? `<a class="row" href="#/i/${enc(item)}">${icon(item)}<span class="grow"><b>${esc(item)}</b><small>${esc([qty && 'počet: ' + qty, note].filter(Boolean).join(' · '))}</small></span><span class="qty">${esc(rate)}</span></a>`
        : `<div class="row"><span class="spr"></span><span class="grow"><b>${esc(item)}</b></span><span class="qty">${esc(rate)}</span></div>`)).join('')}</div>` : ''}
      ${m?.likes ? `<h3>Spokojnosť</h3><div class="card">${m.likes.map(([k, a, c]) => `<div class="drop"><span>${esc({ Loves: '😍 Miluje', Likes: '🙂 Má rád', Dislikes: '🙁 Nemá rád', Hates: '😡 Neznáša' }[k] || k)}</span><span>${esc([a, c].filter(Boolean).join(' · '))}</span></div>`).join('')}</div>` : ''}
      ${m?.shop ? `<h3>Predáva</h3><div class="list">${m.shop.filter(([i], k, all) => all.findIndex((x) => x[0] === i) === k).map(([item, price]) => `<a class="row" href="#/i/${enc(item)}">${icon(item)}<span class="grow"><b>${esc(item)}</b></span><span class="qty">${esc(price)}</span></a>`).join('')}</div>` : ''}
      ${m?.d ? `<details class="more"><summary>📖 Popis z wiki (anglicky)</summary><div class="card">${esc(m.d)}</div></details>` : ''}
      ${m ? `<p class="center"><a class="ln" href="${esc(wikiUrl(m))}" target="_blank" rel="noopener">Otvoriť na oficiálnej wiki ↗</a></p>` : ''}`;
  },

  goals() {
    const goals = store.get('goals', []).filter((n) => itemMap.has(n));
    if (!goals.length) return '<h2>⭐ Moje ciele</h2><p class="empty">Zatiaľ nič. Otvor predmet a daj „Pridať do cieľov“ – appka ti spočíta, čo všetko treba nazbierať.</p>';
    const acc = newAcc();
    goals.forEach((n) => expand(n, 1, new Set(), acc));
    const have = store.get('have', {});
    return `<h2>⭐ Moje ciele</h2><div class="list">${goals.map((n) => `<div class="goal">${itemRow(n)}<button class="btn" data-goal="${esc(n)}" aria-label="Odstrániť">✕</button></div>`).join('')}</div>
      <h3>Spolu treba nazbierať</h3><div class="list">${[...acc.base].map(([n, q]) => `<label class="check"><input type="checkbox" data-have="${esc(n)}" ${have[n] ? 'checked' : ''}>${icon(n)}<span class="grow">${linkItem(n)}<small>${esc(shortHint(n))}</small></span><span class="qty">${q}×</span></label>`).join('')}</div>
      ${acc.stations.size ? `<div class="card"><b>Stanice:</b> ${[...acc.stations].map((x) => linkItem(x)).join(', ')}</div>` : ''}`;
  },

  search(q = '') {
    const r = search(q);
    if (!q.trim()) return '<p class="empty">Napíš názov po anglicky alebo po slovensky, napr. „meč“, „wings“, „elixír“, „pavúk“.</p>';
    return { html: `${r.guides.length ? `<h3>Návody</h3><div class="list">${r.guides.slice(0, 6).map((g) => `<a class="row" href="${g.url}"><span class="em">${g.ic}</span><span class="grow"><b>${esc(g.title)}</b></span><span class="go">›</span></a>`).join('')}</div>` : ''}
      ${r.mobs.length ? `<h3>Moby a NPC (${r.mobs.length})</h3><div class="list">${r.mobs.slice(0, 6).map(mobRow).join('')}</div>` : ''}
      <h3>Predmety (${r.items.length})</h3><div class="list" id="lz"></div>`,
    after: () => lazyList(document.getElementById('lz'), r.items, itemRow) };
  },

  about() {
    return `<h2>Zdroje a licencia</h2><div class="card">
      <p>Dáta o predmetoch, receptoch, moboch a výbave tried pochádzajú z <a class="ln" href="https://terraria.wiki.gg/" target="_blank" rel="noopener">oficiálnej Terraria Wiki</a> a sú pod licenciou <a class="ln" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> (nekomerčné použitie, uvedenie zdroja, rovnaká licencia).</p>
      <p>Obrázky sa načítavajú priamo z wiki. Terraria a jej grafika patria spoločnosti Re-Logic. Toto je neoficiálna fanúšikovská príručka.</p>
      <p>Verzia hry: ${esc(DB.version)}, stav k ${esc(DB.built)}.</p></div>`;
  },
};

/* ---------- router ---------- */
const scrollPos = new Map();
let current = '';
const NAV = { home: 'home', progress: 'progress', stage: 'progress', bosses: 'progress', items: 'items', i: 'items', goals: 'items', mobs: 'mobs', m: 'mobs', world: 'world', build: 'world' };

function render() {
  const hash = location.hash || '#/';
  const [, route = '', ...args] = hash.split('/');
  const name = views[route] ? route : 'home';
  const params = args.map((a) => { try { return decodeURIComponent(a); } catch { return a; } });
  const out = views[name](...params);
  const sameView = current.split('/')[1] === route && ['mobs', 'items', 'world', 'classes', 'search'].includes(route);
  current = hash;
  if (typeof out === 'string') $view.innerHTML = out;
  else { $view.innerHTML = out.html; out.after(); }
  if (name !== 'search') { $q.value = ''; }
  else if (document.activeElement !== $q) $q.value = params[0] || '';
  if (name !== 'search') $q.blur(); // zavrie klávesnicu v telefóne
  $clear.hidden = !$q.value;
  $back.hidden = name === 'home';
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === NAV[name]));
  if (!sameView) window.scrollTo(0, scrollPos.get(hash) || 0);
}
const replace = (hash) => { history.replaceState(history.state, '', hash); render(); };

window.addEventListener('hashchange', () => { if (location.hash !== current) render(); });
window.addEventListener('scroll', () => scrollPos.set(current, window.scrollY), { passive: true });

$q.addEventListener('input', () => {
  const h = '#/search/' + enc($q.value);
  if (location.hash.startsWith('#/search')) replace(h);
  else { history.pushState(null, '', h); render(); }
});
$clear.addEventListener('click', () => { $q.value = ''; replace('#/search/'); $q.focus(); });
$back.addEventListener('click', () => { if (history.length > 1) history.back(); else location.hash = '#/'; });

document.addEventListener('click', (e) => {
  const r = e.target.closest('a[data-replace]');
  if (r) { e.preventDefault(); replace(r.getAttribute('href')); return; }
  const g = e.target.closest('[data-goal]');
  if (g) {
    const n = g.dataset.goal;
    const list = store.get('goals', []);
    store.set('goals', list.includes(n) ? list.filter((x) => x !== n) : [...list, n]);
    const y = window.scrollY; render(); window.scrollTo(0, y);
    return;
  }
  const s = e.target.closest('[data-share]');
  if (s) {
    const url = location.href;
    if (navigator.share) navigator.share({ title: s.dataset.share, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => { s.textContent = '✓ Odkaz skopírovaný'; });
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.stage) {
    const done = store.get('done', {});
    (done[t.dataset.stage] ||= {})[t.dataset.i] = t.checked;
    store.set('done', done);
  } else if (t.dataset.have) {
    const have = store.get('have', {});
    have[t.dataset.have] = t.checked;
    store.set('have', have);
  } else if (t.dataset.phase) replace(`#/classes/${t.dataset.phase}/${t.value}`);
});

async function start() {
  try {
    const res = await fetch('data/data.json');
    DB = await res.json();
  } catch {
    $view.innerHTML = '<p class="empty">Nepodarilo sa načítať dáta. Skontroluj pripojenie a obnov stránku.</p>';
    return;
  }
  DB.items.forEach((i) => itemMap.set(i.n, i));
  DB.mobs.forEach((m) => mobMap.set(m.n, m));
  DB.recipes.forEach((raw) => {
    const r = rec(raw);
    (byResult.get(r.result) || byResult.set(r.result, []).get(r.result)).push(r);
    r.ings.forEach(([n]) => (byIng.get(n) || byIng.set(n, []).get(n)).push(r));
  });
  buildIndex();
  render();
}
start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
