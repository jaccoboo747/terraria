# Terraria príručka

Slovenská príručka k hre Terraria (1.4.6.2) do telefónu: postup hrou, bossovia, moby, biomy, stavby a crafting recepty. Vyhľadáva po anglicky aj po slovensky.

## Zverejnenie (GitHub Pages)

1. `git push -u origin main`
2. Na GitHube: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**
3. O pár minút beží na <https://jaccoboo747.github.io/terraria/>

V telefóne otvor adresu a v menu prehliadača daj **Pridať na plochu**. Kamarátom stačí poslať odkaz.

## Aktualizácia dát po update hry

```bash
cd tools && npm install && npm run build
```

Sťahuje bežné články z wiki pomaly, po jednom (prvýkrát to trvá asi 2 hodiny, stránky sa ukladajú do `tools/cache/`). Na úplne nové dáta priečinok `tools/cache/` zmaž. Potom zvýš `VERSION` v `sw.js`, uprav číslo verzie v `tools/build.mjs`, commitni a pushni.

Návody v slovenčine sú ručne písané v `js/guides.js`.

## Zdroje a licencia

- Dáta: [oficiálna Terraria Wiki](https://terraria.wiki.gg/), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Príručka sa preto smie šíriť len nekomerčne, s uvedením zdroja a pod rovnakou licenciou.
- Obrázky sa načítavajú priamo z wiki. Terraria a jej grafika patria spoločnosti Re-Logic. Neoficiálny fanúšikovský projekt.
