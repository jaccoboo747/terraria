// Stiahne (cez cache) wiki stránky a vyrobí data/data.json.
// Použitie:  node tools/build.mjs [priečinok-cache] [--offline]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { Wiki } from './wiki.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const OFFLINE = args.includes('--offline');
const wiki = new Wiki(args.find((a) => !a.startsWith('--')) || path.join(ROOT, 'tools', 'cache'));
const get = async (hrefs, label) => { if (!OFFLINE) await wiki.fetchAll(hrefs, label); };

const imgByName = new Map();
const squash = (s) => (s || '').replace(/[\u00a0\s]+/g, ' ').trim();
function load(href) {
  const html = wiki.read(href);
  if (!html) return null;
  const $ = cheerio.load(html);
  $('#mw-content-text img[alt]').each((_, e) => {
    const src = $(e).attr('src') || '';
    const m = src.match(/^\/images\/(?:thumb\/)?([^/?]+\.(?:png|gif))/i);
    const alt = $(e).attr('alt');
    if (m && alt && !imgByName.has(alt)) imgByName.set(alt, decodeURIComponent(m[1]));
  });
  $('sup.reference, .eico, style, script, .mw-editsection').remove();
  return $;
}
const href = (a) => (a || '').split('#')[0];

/* ---------- 1. zoznam predmetov ---------- */
await get(['/wiki/Item_IDs', '/wiki/NPC_IDs', '/wiki/Recipes', '/wiki/Chests', '/wiki/Guide:Class_setups'], 'indexy');
const items = [];
const byName = new Map();
{
  const $ = load('/wiki/Item_IDs');
  $('table').first().find('tr').slice(1).each((_, r) => {
    const td = $(r).children('td');
    const a = td.eq(1).find('a').first();
    const name = squash(td.eq(1).text());
    const id = Number(td.eq(0).text());
    if (!name || !(id > 0) || byName.has(name)) return;
    const it = { n: name, id, page: href(a.attr('href')) };
    byName.set(name, items.length);
    items.push(it);
  });
}
function itemIndex(name) {
  if (!byName.has(name)) { byName.set(name, items.length); items.push({ n: name, id: 0 }); } // napr. "Any Wood"
  return byName.get(name);
}
const spanName = ($, el) => squash($(el).find('span.i > span > span > a, span.i a[title]').filter((_, a) => squash($(a).text())).first().text())
  || squash($(el).find('a[title]').first().attr('title'));

/* ---------- 2. recepty ---------- */
const recipesPage = load('/wiki/Recipes');
const stationPages = [...new Set(recipesPage('a[href^="/wiki/Recipes/"]').map((_, a) => href(recipesPage(a).attr('href'))).get())];
await get(stationPages, 'recepty');
const stations = [];
const recipes = [];
const seenRecipe = new Set();
for (const page of stationPages) {
  const $ = load(page);
  if (!$) continue;
  $('table.recipes').each((_, table) => {
    const cap = $(table).find('caption').clone();
    const station = squash(cap.text())
      .replace(/\([^)]*versions?\)/g, '')
      .replace(/\s*(and)\s*(?=Water|Lava|Honey)/g, ' and ')
      .replace(/or\s*(?=Water|Sink|Titanium)/g, ' or ')
      .replace(/\s+/g, ' ').trim();
    let si = stations.indexOf(station);
    if (si < 0) si = stations.push(station) - 1;
    let result = null; let amount = 1;
    $(table).find('tr[data-rowid]').each((__, tr) => {
      const res = $(tr).children('td.result');
      if (res.length) { result = spanName($, res); amount = Number(squash(res.find('.am').text())) || 1; }
      const ings = $(tr).children('td.ingredients').find('li').map((___, li) => {
        const n = spanName($, li);
        return n ? [[itemIndex(n), Number(squash($(li).find('.am').text()).replace(/,/g, '')) || 1]] : null;
      }).get();
      if (!result || !ings.length) return;
      const rec = [itemIndex(result), amount, si, ings];
      const key = JSON.stringify(rec);
      if (!seenRecipe.has(key)) { seenRecipe.add(key); recipes.push(rec); }
    });
  });
}
console.log('predmety', items.length, 'recepty', recipes.length);

/* ---------- 3. NPC, moby, obchody ---------- */
const npcLinks = [];
{
  const $ = load('/wiki/NPC_IDs');
  $('table').first().find('tr').slice(1).each((_, r) => {
    const td = $(r).children('td');
    const h = href(td.eq(1).find('a').first().attr('href'));
    if (h) npcLinks.push({ href: h, id: Number(td.eq(0).text()), name: squash(td.eq(1).clone().children('small,i').remove().end().text()) });
  });
}
await get(npcLinks.map((l) => l.href), 'NPC');

function statText($, td) {
  const base = $(td).find('.m-normal, .m-all').first();
  const t = base.length ? base : $(td).clone();
  t.find('.mode-exclusive, .ssep').remove();
  const first = t.find('.s').first();
  return squash((first.length ? first : t).text());
}
const addSrc = (name, key, row) => {
  const i = byName.get(name);
  if (i === undefined) return;
  const list = (items[i][key] ||= []);
  if (!list.some((x) => x[0] === row[0] && x[1] === row[1])) list.push(row);
};
// Slimes: okrem Gelu padajú veci len vtedy, keď ich slime nesie v sebe
const CARRIED = 'keď ho slime nesie v sebe';
const carried = (who, item) => who === 'Slimes' && item !== 'Gel';
function firstParagraph($) {
  let out = '';
  $('.mw-parser-output').first().children('p').each((_, p) => {
    const t = squash($(p).text().replace(/\s*\([\s/]*\)/g, '')); // prázdne zátvorky po ikonách
    if (!out && t.length > 30) out = t;
  });
  return out.length > 420 ? out.slice(0, 420).replace(/\s+\S*$/, '') + '…' : out;
}

npcLinks.sort((a, b) => (b.id > 0) - (a.id > 0)); // záporné ID sú veľkostné varianty
const mobs = [];
const seenPage = new Set();
for (const link of npcLinks) {
  const url = wiki.idx[link.href]?.url;
  if (!url || seenPage.has(url)) continue;
  seenPage.add(url);
  const $ = load(link.href);
  if (!$) continue;
  const name = squash($('#firstHeading, h1').first().text()) || link.name;
  const box = $('.infobox.npc').first();
  const stat = {};
  $('.infobox.npc .section.statistics table.stat tr').each((_, tr) => {
    const th = squash($(tr).children('th').first().text());
    const td = $(tr).children('td').first();
    if (stat[th] !== undefined) return;
    if (th === 'Type') stat.Type = td.find('.tag').map((__, t) => squash($(t).text())).get();
    else if (th === 'Environment') stat.Environment = td.find('.tag').map((__, t) => squash($(t).text())).get().join(', ');
    else stat[th] = statText($, td);
  });
  if (!stat['Max Life']) { // varianty majú štatistiky v tabuľke
    const t = $('table.terraria').filter((_, e) => squash($(e).find('th').text()).includes('NPC ID') && $(e).find('th').text().includes('Health')).first();
    const head = t.find('tr').first().children('th').map((_, th) => squash($(th).text())).get();
    const row = t.find('tr').filter((_, tr) => squash($(tr).children('td').first().text()) === String(link.id)).first();
    const cells = (row.length ? row : t.find('tr').eq(1)).children('td');
    const off = cells.length - head.length; // "Type" má colspan 2
    head.forEach((h, k) => {
      const key = { Health: 'Max Life', Damage: 'Damage', Defense: 'Defense', 'KB Resist': 'KB Resist' }[h];
      if (key && cells.eq(k + off).length) stat[key] = statText($, cells.eq(k + off));
    });
  }
  const drops = [];
  let world = '';
  const later = [];
  $('.section.drops ul.drops li').each((_, li) => {
    const cls = $(li).attr('class') || '';
    if (cls.includes('groupstart')) { const t = squash($(li).text()); world = /Corrupt worlds/.test(t) ? 'Corruption svet' : /Crimson worlds/.test(t) ? 'Crimson svet' : ''; return; }
    if (cls.includes('groupend')) { world = ''; return; }
    const div = $(li).children('div');
    if (div.length < 2) return;
    const item = spanName($, div.eq(0));
    if (!item) return;
    const qty = squash(div.eq(0).find('small, .am').first().text()).replace(/[()]/g, '') || squash(div.eq(0).text()).match(/\((\d[\d–\- ]*)\)/)?.[1] || '';
    const rate = statText($, div.eq(1));
    const mode = /m-expert/.test(cls) ? 'Expert/Master' : /m-master/.test(cls) ? 'Master' : '';
    const note = [world, mode, /\(when /.test(div.eq(0).text()) ? 'za osobitných podmienok' : ''].filter(Boolean).join(', ');
    (mode ? later : drops).push([item, qty, rate, note]);
  });
  // Expert/Master veci pridáme len ak v Classic nepadajú
  later.forEach((d) => { if (!drops.some((x) => x[0] === d[0])) drops.push(d); });
  const shop = [];
  $('table').filter((_, t) => $(t).find('tr').first().text().includes('Availability')).each((_, t) => {
    $(t).find('tr').slice(1).each((__, tr) => {
      const td = $(tr).children('td');
      if (td.length < 2) return;
      const item = spanName($, td.eq(0));
      const price = squash(td.eq(1).text());
      const cond = squash(td.eq(2).text()).slice(0, 140);
      if (item && byName.has(item)) { shop.push([item, price]); addSrc(item, 'shop', [name, price, cond]); }
    });
  });
  const likes = [];
  $('table.living-preferences tr').slice(1).each((_, tr) => {
    const c = $(tr).children('td,th').map((__, x) => squash($(x).text())).get();
    if (c.length >= 2 && c[1] && c[1] !== 'n/a') likes.push([c[0], c[1], c[2] && c[2] !== 'n/a' ? c[2] : '']);
  });
  drops.forEach((d) => { if (carried(name, d[0])) { d[2] = ''; d[3] = CARRIED; } });
  drops.forEach(([item, qty, rate, note]) => addSrc(item, 'drop', [name, rate, qty, note]));
  const type = stat.Type || [];
  const img = box.find('.section.images img').first().attr('src')?.match(/\/images\/(?:thumb\/)?([^/?]+)/)?.[1];
  mobs.push({
    n: name, type, env: stat.Environment || '', hp: stat['Max Life'] || '', dmg: stat.Damage || '', def: stat.Defense || '',
    kb: stat['KB Resist'] || '', img: img ? decodeURIComponent(img) : undefined, drops, shop: shop.length ? shop : undefined,
    likes: likes.length ? likes : undefined, d: firstParagraph($), url: url.replace('https://terraria.wiki.gg/wiki/', ''),
  });
}
console.log('NPC a moby', mobs.length);

/* ---------- 4. truhlice ---------- */
const PLACES = { 'Surface loot': 'povrchové truhlice', Underground: 'podzemné truhlice', Cavern: 'truhlice v jaskyniach', Dungeon: 'zlaté truhlice v Dungeone', Pyramid: 'pyramída' };
{
  const $ = load('/wiki/Chests');
  if ($) {
    let place = '';
    $('.mw-parser-output').first().find('h2, h3, h4, table.loot-table').each((_, el) => {
      if (el.tagName !== 'table') { const h = squash($(el).text()); place = PLACES[h] || h; return; }
      $(el).find('tr').each((__, tr) => {
        const td = $(tr).children('td');
        if (!td.length) return;
        const item = spanName($, td.eq(0));
        const chance = squash(td.last().text()).match(/\(([\d.]+%)\)/)?.[1] || '';
        const i = byName.get(item);
        if (i !== undefined && !items[i].chest?.some((c) => c[0] === place)) addSrc(item, 'chest', [place, chance]);
      });
    });
  }
}

/* ---------- 5. stránky predmetov ---------- */
const craftable = new Set(recipes.filter((r) => !/Shimmer|Chlorophyte/.test(stations[r[2]])).map((r) => r[0]));
const ingredient = new Set(recipes.flatMap((r) => r[3].map((x) => x[0])));
const GEAR = /(sword|blade|bow|repeater|gun|rifle|staff|wand|tome|book|whip|yoyo|spear|lance|flail|boomerang|launcher|pickaxe|axe|hammer|drill|chainsaw|helmet|mask|headgear|hood|hat|breastplate|chainmail|mail|plate|shirt|greaves|leggings|boots|wings|shield|charm|emblem|ring|amulet|necklace|glove|gauntlet|horseshoe|balloon|bottle|potion|hook|fragment|bar|ore|soul|arrow|bullet|saber|claymore|scythe|dagger|knife|claws|cloak|scarf|belt|watch|compass|mirror|phone)s?$/i;
const GENERATED = / (Banner|Music Box)$|^Music Box \(/; // majú jednoduché pravidlo, netreba stránku
// nábytok a dekorácie: stačí recept, stránku netreba
const FURNITURE = /(Wall|Fence|Platform|Chair|Table|Work Bench|Bed|Bathtub|Bookcase|Candelabra|Candle|Chandelier|Chest|Clock|Door|Dresser|Lamp|Lantern|Piano|Sink|Sofa|Toilet|Vase|Block|Brick|Painting|Statue|Beam|Column|Fountain|Trophy|Relic|Kite|Cage|Jar|Wallpaper)\)?$/;
const classGear = new Set();
{
  const $ = load('/wiki/Guide:Class_setups');
  $?.('.guide-class-setups span.i a[title]').each((_, a) => classGear.add($(a).attr('title')));
}
const rank = (i) => {
  const it = items[i];
  if (!it.page || GENERATED.test(it.n)) return 9;
  const found = it.drop || it.shop || it.chest;
  if (!craftable.has(i) && ingredient.has(i)) return 0;
  if (!craftable.has(i) && !found) return 1;
  if (GEAR.test(it.n)) return 2;
  if (!craftable.has(i)) return 3;
  if (classGear.has(it.n) || !FURNITURE.test(it.n)) return 4;
  return 9;
};
const order = items.map((_, i) => i).filter((i) => rank(i) < 9).sort((a, b) => rank(a) - rank(b) || a - b);
await get(order.map((i) => items[i].page), 'predmety');

const KEEP = { Damage: 'dmg', Defense: 'def', Knockback: 'kb', Mana: 'mana', 'Critical chance': 'crit', 'Use time': 'use', 'Pickaxe power': 'pick', 'Axe power': 'axe', 'Hammer power': 'hammer', 'Fishing power': 'fish', 'Bait power': 'bait', Tooltip: 'tt', Sell: 'sell', Buy: 'buy', Rarity: 'rare' };
const pageCache = new Map();
let parsed = 0;
for (const it of items) {
  if (!it.page) continue;
  const url = wiki.idx[it.page]?.url;
  if (!url) continue;
  let info = pageCache.get(url);
  if (!info) {
    const $ = load(it.page);
    if (!$) continue;
    info = { d: firstParagraph($), boxes: [], drops: [] };
    $('.infobox.item').each((_, b) => {
      const ids = $(b).find('.section.ids li').filter((__, li) => $(li).text().includes('Item ID')).find('b').map((__, x) => Number($(x).text())).get();
      const s = {}; let types = [];
      $(b).find('.section.statistics table.stat tr').each((__, tr) => {
        // popisok má niekedy zvlášť verziu pre PC a mobil – necháme prvú (PC)
        const td = $(tr).children('td').first();
        if (td.find('img[alt$="version"]').length && td.find('.gameText').length) td.html(td.find('.gameText').first().html());
      });
      $(b).find('.section.statistics table.stat tr').each((__, tr) => {
        const th = squash($(tr).children('th').first().text());
        const td = $(tr).children('td').first();
        if (th === 'Type') types = td.find('.tag').map((___, t) => squash($(t).text())).get();
        else if (th === 'Rarity') s.rare = td.find('a[title]').attr('title')?.match(/rarity (-?\d+)/)?.[1];
        else if (KEEP[th]) {
          const v = th === 'Tooltip' ? squash(td.html().replace(/<br\s*\/?>/g, ' / ').replace(/<[^>]+>/g, '')) : statText($, td);
          if (v) s[KEEP[th]] = v.replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').slice(0, 200);
        }
      });
      info.boxes.push({ ids, s, types });
    });
    // tabuľka "Obtained from" (kto/čo to dáva) – len ak stránka patrí jednému predmetu
    if (info.boxes.length <= 1) {
      $('.drop.infobox table tr').each((_, tr) => {
        const td = $(tr).children('td');
        if (td.length < 3) return;
        const who = td.eq(0).find('a[title]').last();
        const entity = (squash(who.text()) || squash(who.attr('title'))).replace(/(\S)\(/, '$1 (');
        const rate = statText($, td.eq(2));
        if (entity && rate) info.drops.push([entity, rate, statText($, td.eq(1))]);
      });
    }
    pageCache.set(url, info);
  }
  parsed++;
  const box = info.boxes.find((b) => b.ids.includes(it.id)) || (info.boxes.length === 1 ? info.boxes[0] : null);
  if (box) { if (Object.keys(box.s).length) it.s = box.s; if (box.types.length) it.t = box.types; }
  if (info.d) it.d = info.d;
  it.url = url.replace('https://terraria.wiki.gg/wiki/', '');
  info.drops.forEach(([who, rate, qty]) => addSrc(it.n, 'drop',
    carried(who, it.n) ? [who, '', qty, CARRIED] : [who, rate, qty]));
}
console.log('predmety so stránkou', parsed);

/* ---------- 6. odporúčaná výbava podľa tried ---------- */
const classes = [];
{
  const $ = load('/wiki/Guide:Class_setups');
  $('.guide-class-setups').each((_, card) => {
    const head = $(card).find('.main-heading .hgroup').first();
    const cls = squash(head.children('.main').text());
    const phase = squash(head.children().not('.main').text());
    const cats = [];
    $(card).children('.box').each((__, box) => {
      const title = squash($(box).children('.title').text());
      const list = [];
      $(box).find('span.i').each((___, s) => {
        if ($(s).parents('span.i, li, .note').length) return;
        const name = squash($(s).children('span').find('a').first().text());
        if (!name || list.some((x) => x[0] === name)) return;
        const best = $(s).parents('.box').filter((____, b) => squash($(b).children('.title').text()) === 'Best').length > 0;
        list.push([name, best ? 1 : 0]);
      });
      if (list.length) cats.push([title, list]);
    });
    if (cls && cats.length) classes.push({ phase, cls, cats });
  });
}
console.log('karty tried', classes.length);

/* ---------- zápis ---------- */
for (const it of items) {
  const img = imgByName.get(it.n);
  if (img && img !== it.n.replace(/ /g, '_') + '.png') it.img = img;
  delete it.page;
}
const out = { version: '1.4.6.2', built: new Date().toISOString().slice(0, 10), items, stations, recipes, mobs, classes };
fs.writeFileSync(path.join(ROOT, 'data', 'data.json'), JSON.stringify(out));
const src = items.filter((i, k) => craftable.has(k) || i.drop || i.shop || i.chest).length;
console.log(`hotovo: ${(fs.statSync(path.join(ROOT, 'data', 'data.json')).size / 1e6).toFixed(2)} MB, so zdrojom ${src}/${items.length}`);
