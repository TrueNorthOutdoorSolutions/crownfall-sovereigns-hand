export const roster = ['varr','rowan','solara'] as const;
export type CourtId = typeof roster[number];
export function inCourt(id:string):id is CourtId {
  return roster.some(key=>key===id);
}
