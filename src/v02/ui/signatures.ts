// Presentation only. Each path points outward from a circular frame.
export const marks = {
  arrow: 'M0 0V-114M-13-84L0-116 13-84 0-94ZM-12-28L0-42 12-28M-8-18L0-28 8-18',
  blade: 'M0 0V-105M0-119L10-88 5-34H-5L-10-88ZM-20-42L0-30 20-42M-5-8L0-15 5-8 0-1Z',
  sun: 'M0-126L8-77 27-63 9-55 0-8-9-55-27-63-8-77ZM0-84L5-65 0-46-5-65Z',
  wing: 'M0 0Q-46-42 34-115Q6-71 8-52L33-78Q30-58 7-28L24-41Q20-19 0 0ZM0 0Q-12-42 19-91',
  wall: 'M0 0Q-29-26-25-79L0-96 25-79Q29-26 0 0ZM0-8V-88M-20-62L0-76 20-62M-18-43L0-56 18-43',
  flame: 'M0 0Q-38-21-13-77L-10-44Q10-77-2-127Q26-104 17-56L28-71Q38-28 0 0ZM0-8Q-13-27 5-62Q13-24 0-8',
  claw: 'M-22-3Q-35-59-12-106L-22-3ZM0 0Q-13-63 12-132L0 0ZM22-4Q13-56 38-96L22-4Z',
  tide: 'M0 0C-47-43 36-91 0-120C68-76-22-48 0 0ZM0 0Q-26-28-23-74M5-6Q5-37 31-55',
  leaf: 'M0 0Q-52-64 16-116Q37-35 0 0ZM0 0Q-6-55 12-98M-5-35L-20-62M-2-52L22-76',
  bolt: 'M-8 0L-26-48-9-44-21-80 5-74 17-132 15-61-2-63 14-28-6-32Z',
  hex: 'M0-116L31-83V-46L0-24-31-46V-83ZM0-96L20-64 0-36-20-64ZM0 0V-44M0-77V-135',
  moon: 'M-10 0Q-57-52 7-113Q-22-54 25-39ZM13-102L19-84 32-79 19-74 13-56 8-74-4-79 8-84Z',
  prism: 'M0-128L24-74 0 0-24-74ZM0-128L-10-66 0 0 10-66ZM-24-74L0-55 24-74',
  thorn: 'M0 0Q-28-57 10-120L2-83 25-97 0-65 23-62 0-49ZM-10-44L-30-65-14-60',
  orbit: 'M0 0L-26-41 12-63-7-89 16-130M-26-46L-21-41-26-36-31-41ZM12-73L19-63 12-53 5-63ZM-7-95L-1-89-7-83-13-89Z',
  crown: 'M-32-77L-15-58 0-98 15-58 32-77 22-39H-22ZM0-33L7-20 0 0-7-20Z',
};
type Design = [keyof typeof marks, string, number, number];
// Shape, light colour, ray count and sweep angle. Negative sweeps turn counterclockwise.
const designs: Record<string, Design> = {
  rowan:['arrow','#9cefc7',9,19], kael:['blade','#7fcaff',5,-35], solara:['sun','#ffcf6c',12,22],
  elara:['wing','#afffe0',6,-24], solenne:['flame','#ff914d',8,25], aurelia:['crown','#ffdb77',6,20],
  varr:['wall','#83cdfa',8,-12], sol:['sun','#ffb542',16,35], fen:['claw','#ff6555',3,-42],
  emberling:['flame','#ffbd59',12,-33], mirella:['tide','#5aefd9',9,52], grizz:['claw','#e3ae75',6,23],
  ignara:['flame','#ff5333',6,48], pyrax:['wing','#ff743d',4,-38], aurex:['flame','#ffb533',16,52],
  bramble:['leaf','#8bef8c',7,30], kira:['bolt','#68dfff',5,48], grimm:['wall','#a0d9ce',5,-18],
  pip:['sun','#ff8151',7,-38], torren:['wall','#63d9d5',10,16], nyx:['moon','#a696ff',3,-54],
  hexie:['hex','#ed9fff',6,42], bolt:['hex','#71d9ff',8,14], gearwick:['hex','#ffb765',12,-25],
  shade:['blade','#ad8fff',3,55], borin:['wall','#ff9747',6,31], seren:['wing','#a4ccff',9,39],
  thorn:['thorn','#a6e75d',11,-46], dax:['arrow','#fb8ef3',4,-55], rask:['claw','#ff9944',8,37],
  hex3:['hex','#bc86ff',3,-46], valkara:['wing','#ffe3a1',8,-52], dreadmouth:['thorn','#55d9be',13,34],
  spark:['bolt','#7cfff6',8,-24], orion:['orbit','#86a5ff',6,29], maeve:['leaf','#eb98ed',5,-29],
  ronin:['blade','#ee777d',4,42], morrow:['moon','#6cefc8',6,24], blacktide:['tide','#6e97ff',5,-44],
  knuckle:['wall','#ff826a',4,22], zyrak:['prism','#bd91ff',10,-39], astryon:['blade','#88e4ff',7,51],
  vespera:['moon','#ed77c8',8,-26], titanrho:['wall','#ffc382',12,-17], elysian:['wing','#fff195',12,44],
  veilwalker:['prism','#9575ff',3,63], gaia:['leaf','#38dfab',12,-30], ladyvolt:['bolt','#ada1ff',12,56],
  vessimer:['tide','#d5ed6e',7,-29], noctara:['moon','#9c62ff',12,42], atlas:['hex','#66efff',16,25],
  unwritten:['crown','#65ead3',4,-45], veyra:['orbit','#ef92ff',9,-64], mother:['leaf','#acf673',16,46],
  crownless:['crown','#e7eeff',3,-70],
};

export function signature(id: string, second = false) {
  const [shape, tint, rays, angle] = designs[id] ?? designs.kael;
  return { shape, tint, rays, angle: second ? -angle : angle, mark: marks[shape] };
}
