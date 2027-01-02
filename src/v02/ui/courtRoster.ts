import {ALL_LINES,champion} from '../content/cards';
export function swordsman(id:string):id is 'aurelia'|'kael'{return id==='aurelia'||id==='kael';}
export function rankedSculpt(id:string){return id==='varr'||swordsman(id)||id==='elara'||id==='seren';}

const sculpted = ['varr','rowan','solara','aurelia','kael','elara','seren'] as const;
export type CourtId = typeof sculpted[number];
export function hasSculpt(id:string):id is CourtId {
  return sculpted.some(key=>key===id);
}
export const roster = ALL_LINES.filter(line=>!line.set || line.set===1)
  .filter(line=>!line.family || line.family==='champion')
  .map(line=>line.canonId)
  .sort((a,b)=>champion(a).name.localeCompare(champion(b).name));
export function inCourt(id:string) {
  return roster.includes(id);
}
