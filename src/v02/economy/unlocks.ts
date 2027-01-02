import type { Profile } from './profile';

export const chapters = ['I', 'II', 'III', 'IV', 'V'];
export const prizes = ['ember', 'iron', 'veil', 'vault', 'brood'];
export function deckLock(profile: Profile, deck: string) {
  const index = prizes.indexOf(deck);
  const id = 'c' + (index + 1) + '-crowning';
  if (index < 0 || profile.campaign?.[id] || profile.previousClears?.includes(id)) return '';
  return 'Clear Chapter ' + chapters[index];
}
