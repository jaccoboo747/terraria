/* Suroviny, ktoré sa jednoducho zbierajú vo svete (krátky slovenský návod). */
export const NATURAL = {
  'Wood': 'rúbaním stromov v lese', 'Boreal Wood': 'stromy v snežnom biome', 'Rich Mahogany': 'stromy v džungli', 'Palm Wood': 'palmy na pláži', 'Ebonwood': 'stromy v Corruption', 'Shadewood': 'stromy v Crimson', 'Pearlwood': 'stromy v Hallow (Hardmode)', 'Ash Wood': 'popolové stromy v pekle',
  'Dirt Block': 'kopaním hliny', 'Stone Block': 'kopaním kameňa', 'Sand Block': 'púšť a pláž', 'Clay Block': 'ložiská hliny blízko povrchu', 'Mud Block': 'džungľa a hríbový biom', 'Snow Block': 'snežný biom', 'Ice Block': 'snežný biom pod zemou', 'Ash Block': 'peklo', 'Cactus': 'rúbaním kaktusov v púšti',
  'Copper Ore': 'kopaním pod zemou (svet má meď alebo cín)', 'Tin Ore': 'kopaním pod zemou (svet má meď alebo cín)', 'Iron Ore': 'kopaním pod zemou (svet má železo alebo olovo)', 'Lead Ore': 'kopaním pod zemou (svet má železo alebo olovo)',
  'Silver Ore': 'hlbšie pod zemou (striebro alebo volfrám)', 'Tungsten Ore': 'hlbšie pod zemou (striebro alebo volfrám)', 'Gold Ore': 'v jaskyniach (zlato alebo platina)', 'Platinum Ore': 'v jaskyniach (zlato alebo platina)',
  'Demonite Ore': 'Corruption, Eye of Cthulhu, Eater of Worlds', 'Crimtane Ore': 'Crimson, Eye of Cthulhu, Brain of Cthulhu', 'Meteorite': 'spadnutý meteorit', 'Obsidian': 'tam, kde sa stretne voda s lávou', 'Hellstone': 'v pekle – pozor na lávu',
  'Cobalt Ore': 'Hardmode, po rozbití oltárov', 'Palladium Ore': 'Hardmode, po rozbití oltárov', 'Mythril Ore': 'Hardmode, po rozbití oltárov', 'Orichalcum Ore': 'Hardmode, po rozbití oltárov', 'Adamantite Ore': 'Hardmode, hlboko po rozbití oltárov', 'Titanium Ore': 'Hardmode, hlboko po rozbití oltárov',
  'Chlorophyte Ore': 'podzemná džungľa v Hardmode (krompáč 200 %)', 'Luminite': 'padá z Moon Lorda',
  'Amethyst': 'drahokam v jaskyniach', 'Topaz': 'drahokam v jaskyniach', 'Sapphire': 'drahokam v jaskyniach', 'Emerald': 'drahokam v jaskyniach', 'Ruby': 'drahokam v jaskyniach', 'Diamond': 'drahokam hlboko v jaskyniach', 'Amber': 'púšťové fosílie (Extractinator)',
  'Cobweb': 'pavučiny v jaskyniach', 'Fallen Star': 'v noci padajú z neba', 'Mushroom': 'na tráve v lese', 'Glowing Mushroom': 'hríbový biom', 'Water Bucket': 'naber vodu prázdnym vedrom', 'Lava Bucket': 'naber lávu prázdnym vedrom', 'Honey Bucket': 'naber med vedrom v úli', 'Honey Block': 'spoj med s vodou',
  'Daybloom': 'kvitne v lese cez deň', 'Moonglow': 'džungľa, kvitne v noci', 'Blinkroot': 'pod zemou v hline', 'Deathweed': 'Corruption/Crimson', 'Waterleaf': 'púšť, kvitne za dažďa', 'Fireblossom': 'peklo', 'Shiverthorn': 'snežný biom',
  'Life Crystal': 'srdcia v jaskyniach', 'Hive': 'rozbíjaním včelieho úľa', 'Marble Block': 'mramorové jaskyne', 'Granite Block': 'žulové jaskyne',
  'Jungle Spores': 'svietiace zelené rastliny v podzemnej džungli',
  'Ebonstone Block': 'kopaním fialového kameňa v Corruption', 'Crimstone Block': 'kopaním červeného kameňa v Crimson', 'Pearlstone Block': 'kopaním kameňa v Hallow (Hardmode)',
  'Ebonsand Block': 'piesok v Corruption', 'Crimsand Block': 'piesok v Crimson', 'Pearlsand Block': 'piesok v Hallow (Hardmode)', 'Silt Block': 'sivé ložiská pod zemou',
  'Purple Ice Block': 'ľad v Corruption', 'Red Ice Block': 'ľad v Crimson', 'Pink Ice Block': 'ľad v Hallow (Hardmode)',
  'Vile Mushroom': 'na tráve v Corruption', 'Vicious Mushroom': 'na tráve v Crimson', 'Life Fruit': 'podzemná džungľa v Hardmode, po mechanickom bossovi',
  'Platinum Coin': 'zo 100 zlatých mincí',
  'Coral': 'dno oceánu', 'Seashell': 'na pláži', 'Sturdy Fossil': 'púštne podzemie v Hardmode', 'Desert Fossil': 'púštne podzemie',
};

// živočíchy, ryby a ďalšie veci, ktoré sa získavajú rovnakým spôsobom
const same = (how, names) => names.split(', ').forEach((x) => { NATURAL[x] ??= how; });
same('chytíš sieťkou (Bug Net)', 'Bunny, Squirrel, Red Squirrel, Bird, Blue Jay, Cardinal, Duck, Mallard Duck, Grebe, Seagull, Owl, Penguin, Toucan, Mouse, Rat, Frog, Turtle, Jungle Turtle, Seahorse, Water Strider, Snail, Glowing Snail, Magma Snail, Grubby, Sluggy, Buggy, Grasshopper, Firefly, Lightning Bug, Lavafly, Ladybug, Stinkbug, Maggot, Scorpion, Black Scorpion, Truffle Worm, Faeling, Prismatic Lacewing, Green Fairy, Blue Fairy, Pink Fairy, Blue Macaw, Scarlet Macaw, Gray Cockatiel, Yellow Cockatiel, Julia Butterfly, Monarch Butterfly, Purple Emperor Butterfly, Red Admiral Butterfly, Sulphur Butterfly, Tree Nymph Butterfly, Ulysses Butterfly, Zebra Swallowtail Butterfly, Hell Butterfly, Black Dragonfly, Blue Dragonfly, Green Dragonfly, Orange Dragonfly, Red Dragonfly, Yellow Dragonfly, Pupfish, Goldfish');
same('vzácny zlatý živočích – chytíš sieťkou', 'Gold Bird, Gold Bunny, Gold Butterfly, Gold Dragonfly, Gold Goldfish, Gold Frog, Gold Grasshopper, Gold Ladybug, Gold Mouse, Gold Seahorse, Gold Squirrel, Gold Water Strider');
same('drahokamové zvieratko v jaskyniach – chytíš sieťkou', 'Amber Bunny, Amber Squirrel, Amethyst Bunny, Amethyst Squirrel, Diamond Bunny, Diamond Squirrel, Emerald Bunny, Emerald Squirrel, Ruby Bunny, Ruby Squirrel, Sapphire Bunny, Sapphire Squirrel, Topaz Bunny, Topaz Squirrel');
same('vylovíš udicou', 'Bass, Salmon, Tuna, Trout, Shrimp, Red Snapper, Neon Tetra, Atlantic Cod, Flounder, Double Cod, Flarefin Koi, Damselfish, Variegated Lardfish, Armored Cavefish, Crimson Tigerfish, Chaos Fish, Ebonkoi, Stinkfish, Prismite, Hemopiranha, Frost Minnow, Princess Fish, Obsidifish, Specular Fish, Golden Carp, Rock Lobster, Honeyfin, Pufferfish, Balloon Pufferfish, Frog Leg');
same('na pláži a pri oceáne', 'Starfish, Junonia Shell, Tulip Shell, Lightning Whelk Shell');
same('z mušlí (Oyster)', 'White Pearl, Black Pearl, Pink Pearl');
same('debna – vylovíš udicou', 'Boreal Crate, Titanium Crate, Divine Crate, Mythril Crate, Bramble Crate, Mirage Crate, Hellstone Crate, Seaside Crate, Azure Crate, Pearlwood Crate, Defiled Crate, Hematic Crate, Stockade Crate');
same('kúpiš od spokojného NPC v danom biome', 'Forest Pylon, Hallow Pylon, Jungle Pylon, Mushroom Pylon, Underworld Pylon, Desert Pylon, Snow Pylon, Ocean Pylon, Cavern Pylon');
same('vzácny drop v danom biome v Hardmode', 'Corruption Key, Crimson Key, Jungle Key, Hallowed Key, Frozen Key, Desert Key');
same('pod povrchom púšte daného biomu', 'Hardened Ebonsand Block, Ebonsandstone Block, Hardened Pearlsand Block, Pearlsandstone Block, Hardened Crimsand Block, Crimsandstone Block');
same('rastlina na farbivá – rastie vo svete, predáš ju Dye Traderovi alebo vyrobíš farbu', 'Orange Bloodroot, Yellow Marigold, Lime Kelp, Green Mushroom, Teal Mushroom, Sky Blue Flower, Blue Berries, Pink Prickly Pear');
same('vylovíš udicou (slúži ako návnada)', 'Blue Jellyfish (bait), Green Jellyfish (bait), Pink Jellyfish (bait)');
same('bambus rastie v džungli', 'Bamboo, Large Bamboo');
same('kosením trávy', 'Hay');
same('odmena za úlohy od Anglera', 'Angler Hat, Angler Vest, Angler Pants');

export const ANY_GROUPS = {
  'Any Wood': ['Wood', 'Boreal Wood', 'Rich Mahogany', 'Palm Wood', 'Ebonwood', 'Shadewood', 'Pearlwood', 'Ash Wood'],
  'Any Iron Bar': ['Iron Bar', 'Lead Bar'],
  'Any Silver Bar': ['Silver Bar', 'Tungsten Bar'],
  'Any Gold Bar': ['Gold Bar', 'Platinum Bar'],
  'Any Cobalt Bar': ['Cobalt Bar', 'Palladium Bar'],
  'Any Mythril Bar': ['Mythril Bar', 'Orichalcum Bar'],
  'Any Adamantite Bar': ['Adamantite Bar', 'Titanium Bar'],
  'Any Stone Block': ['Stone Block', 'Ebonstone Block', 'Crimstone Block', 'Pearlstone Block'],
  'Any Magic Mirror': ['Magic Mirror', 'Ice Mirror'],
  'Any Sand Block': ['Sand Block', 'Ebonsand Block', 'Crimsand Block', 'Pearlsand Block'],
};
