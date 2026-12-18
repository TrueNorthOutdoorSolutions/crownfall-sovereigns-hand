import { battleById, reached } from '../../campaign/oath';
import { watch, isWatch } from '../../campaign/side';
import { ACT_I, type Bout, type Chapter } from '../../campaign/act1';
import type { Profile } from '../../economy/profile';

export function chapterOpen(profile: Profile, index: number) {
  return index === 0 || !!profile.campaign?.[ACT_I.chapters[index - 1].bouts.at(-1)!.id];
}

export function boutOpen(profile: Profile, chapter: Chapter, bout: Bout) {
  const battle = battleById(bout.id);
  if (battle) return chapter === ACT_I.chapters[0] && reached(battle, id => !!profile.campaign?.[id]);
  if (isWatch(bout)) {
    const previous = watch[bout.bout - 2];
    return chapter === ACT_I.chapters[0] && (!previous || !!profile.campaign?.[previous.id]);
  }
  const index = chapter.bouts.indexOf(bout);
  return index === 0 || (index > 0 && !!profile.campaign?.[chapter.bouts[index - 1].id]);
}
