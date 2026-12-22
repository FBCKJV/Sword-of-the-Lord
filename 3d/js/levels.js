// Three descents. One character per 3 m cell:
//   # wall   . floor   , floor under the high throne-room vault   ~ lava
//   S start  P pillar  o oil (restores a shield)  G sealed gate  E way down
//   A armour in plain sight   B armour hidden down a side passage
//   1 2 3 demons       a b c the scroll holding demon 1 / 2 / 3's verse
import { VERSE_TIERS, BOSS_LADDER } from '../../js/data/verses.js';

export const DEPTHS = [
  { name:'The Broad Way', sub:'Matthew 7:13', demons:['flameimp','hellhound'], armour:['truth','righteousness'], tiers:[1,2], face:0,
    tint:0xb9a184, fog:0x0d0906, torch:0xff9a45, map:[
    '###############',
    '#a...##########',
    '#....####...b.#',
    '###.####......#',
    '###.....1.....#',
    '###.###.#....A#',
    '#....##.####.##',
    '#.S..#...###.##',
    '#....#.o.#...##',
    '######...#.2.##',
    '#######.##...##',
    '#######B###.###',
    '###########G###',
    '###########E###',
    '###############'] },
  { name:'The Valley of Dry Bones', sub:'Ezekiel 37', demons:['wraith','boneguard'], armour:['peace','faith'], tiers:[2,3], face:Math.PI,
    tint:0x9aa39a, fog:0x070b0a, torch:0xffb668, bones:true, map:[
    '#################',
    '#.S.#####...a...#',
    '#...#####.P...P.#',
    '#.......1.......#',
    '#...###.#.P...P.#',
    '####....#A......#',
    '#..o.#######.####',
    '#...##...###.####',
    '##.###.b........#',
    '##B###...###..2.#',
    '############....#',
    '##############.##',
    '##############G##',
    '##############E##',
    '#################'] },
  { name:'The Bottomless Pit', sub:'Revelation 9', demons:['bladefiend','shadowdervish','satan'], armour:['salvation','spirit'], tiers:[3,4,'boss'], face:Math.PI,
    glow:'4.4', tint:0xa8857a, fog:0x0e0403, torch:0xff6a2a, bones:true, map:[
    '###################',
    '#.Sa############B##',
    '#...####...#####.##',
    '##.#####...#....o##',
    '##.......1......###',
    '###########.#######',
    '#######..b......###',
    '#######.......c.###',
    '#######A...2....###',
    '###########G#######',
    '######,,,,,,,,,,,##',
    '######~~,,,,,,,~~##',
    '######~~P,,,,,P~~##',
    '######~~,,,,,,,~~##',
    '######~~,,,,,,,~~##',
    '######~~P,,,,,P~~##',
    '######~~,,,,,,,~~##',
    '######,,,,,3,,,,,##',
    '######,,,,,,,,,,,##',
    '###################'] }
];

const pick = (arr, used) => {
  const fresh = arr.filter(v => !used.has(v.ref)), from = fresh.length ? fresh : arr;
  const v = from[Math.floor(Math.random()*from.length)]; used.add(v.ref); return v;
};
// Tier 1 verses are two or three words long, so the first demon carries three.
export function versesFor(tier, used, wins = 0){
  if(tier === 'boss') return [0,1].map(i => BOSS_LADDER[(wins + i) % BOSS_LADDER.length]);
  if(tier === 1) return [pick(VERSE_TIERS[1], used), pick(VERSE_TIERS[1], used), pick(VERSE_TIERS[1], used)];
  return [pick(VERSE_TIERS[tier], used)];
}
export const allRefs = () => [...Object.values(VERSE_TIERS).flat(), ...BOSS_LADDER].map(v => v.ref);
