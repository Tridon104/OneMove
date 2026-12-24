export type LessonReview = { due: number; interval: number };

export function scheduleLesson(previous:LessonReview|undefined,date:string,remembered:boolean):LessonReview {
  const today = Date.parse(date);
  // Replaying on the same day must not skip the next recall session.
  if (remembered && previous && previous.due > today) return previous;
  const interval = !remembered || !previous ? 1 :
    previous.interval === 1 ? 3 : previous.interval === 3 ? 7 : 14;
  return {interval, due:today + interval * 86400000};
}
