// Pomalé sťahovanie bežných článkov z terraria.wiki.gg do lokálnej cache.
// robots.txt wiki zakazuje /api.php a /wiki/Special: – preto čítame iba obyčajné stránky, po jednej.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE = 'https://terraria.wiki.gg';
const UA = 'TerrariaPrirucka/1.0 (personal fan guide)';
const PAUSE_MS = 1100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Wiki {
  constructor(dir) {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true });
    this.idxPath = path.join(dir, 'index.json');
    this.idx = fs.existsSync(this.idxPath) ? JSON.parse(fs.readFileSync(this.idxPath, 'utf8')) : {};
  }
  has(href) { return Boolean(this.idx[href]); }
  read(href) {
    const e = this.idx[href];
    return e?.file ? fs.readFileSync(path.join(this.dir, e.file), 'utf8') : null;
  }
  save() { fs.writeFileSync(this.idxPath, JSON.stringify(this.idx)); }

  async fetchAll(hrefs, label = '') {
    const todo = [...new Set(hrefs)].filter(
      (h) => !this.has(h) && h.startsWith('/wiki/') && !/\?|\/wiki\/(Special|File|User|Data|MediaWiki)(:|%3A)/i.test(h),
    );
    if (todo.length) console.log(`${label}: sťahujem ${todo.length} stránok`);
    let n = 0;
    for (const href of todo) {
      try {
        const r = await fetch(BASE + href, { headers: { 'User-Agent': UA } });
        if (r.status === 429 || r.status === 503) { console.log('spomaľujem', r.status); await sleep(90000); continue; }
        if (r.status === 403) throw new Error('STOP: wiki vrátila 403');
        if (!r.ok) this.idx[href] = { status: r.status };
        else {
          const url = r.url.split('#')[0];
          const file = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16) + '.html';
          fs.writeFileSync(path.join(this.dir, file), await r.text());
          this.idx[href] = { file, url };
        }
      } catch (e) {
        if (e.message.startsWith('STOP')) { this.save(); throw e; }
        console.log('chyba', href, e.message);
      }
      if (++n % 50 === 0) { this.save(); console.log(`${label}: ${n}/${todo.length}`); }
      await sleep(PAUSE_MS);
    }
    this.save();
  }
}
