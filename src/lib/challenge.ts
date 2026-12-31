import {isTrack, tracks,isSeason,seasons} from "./daily-level";
import type {DailyRecord} from "./progress";
import { CUP_MAX_MS, cupPoints, clock, type CupRound } from "./cup";
import { labels, type Language } from "./language";
import { CUP_SIZE, RATED_CUP_START } from "./schedule";

export type Invite = { course?:DailyRecord["course"]; kind: "daily" | "cup"; date: string; round: CupRound };

// A fragment carries a friendly target, never a puzzle solution, identity or ticket.
export function inviteCode({ kind, date, round, course }: Invite) {
  const pattern = round.marks.map(hit => hit ? "1" : "0").join("");
  return "#" + (isSeason(course) ? "pico"+(course-8) : isTrack(course) ? "level"+(course-3) : course === 3 ? "tactics" : course === 2 ? "five" : kind === "daily" && round.ms ? "duel" : kind) + "=" + date.replaceAll("-", "") + "." + pattern +
    (round.ms ? "." + Math.floor(round.ms / 100) : "");
}

export function readInvite(hash: string, today: string): Invite | null {
  const match = /^#(daily|cup|duel|five|tactics|level[1-5]|pico[1-5])=(\d{4})(\d{2})(\d{2})\.([01]{5,8})(?:\.(\d{1,10}))?$/.exec(hash);
  if (!match) return null;
  const kind = match[1] === "cup" ? "cup" : "daily";
  const date = match.slice(2, 5).join("-");
  const day = Date.parse(date + "T00:00:00Z");
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== date || date > today) return null;
  const marks = [...match[5]].map(bit => bit === "1");
  const ms = Number(match[6] || 0) * 100;
  if (kind === "cup" ? marks.length !== CUP_SIZE || ms < 3800 || ms > CUP_MAX_MS :
    marks.length !== 5 || (match[1] === "duel" ? !ms : match[1] === "daily" && match[6] !== undefined)) return null;
  return { ...(match[1].startsWith("pico") ? {course:seasons[Number(match[1][4])-1]} : match[1].startsWith("level") ? {course:tracks[Number(match[1][5])-1]} : match[1] === "tactics" ? {course:3 as const} : match[1] === "five" ? {course:2 as const} : {}), kind, date, round: { marks, ms, hits: marks.filter(Boolean).length } };
}

export function duelMargin(a: CupRound,b: CupRound) {
  return a.hits - b.hits || (a.ms && b.ms ? b.ms - a.ms : 0);
}

export function challengeText(invite: Invite, language: Language, base: string, streak=0) {
  const t = labels(language);
  const { kind, round, date } = invite;
  const cup = kind === "cup";
  const grid = round.marks.map(hit => hit ? "🟩" : cup ? "⬜" : "🟨").join("");
  const name = cup ? t("Coppa Pico", "Pico Cup") : t("Sfida del giorno", "Daily Five");
  const score = round.hits + "/" + round.marks.length +
    (cup && date >= RATED_CUP_START ? " · " + cupPoints(round.marks) + t(" pt", " pts") : "");
  const result = round.ms ? score + " · " + clock(round.ms) : score + t(" al primo colpo", " first try");
  return ["♟ ChessFive · " + name + " · " + date, grid, result + (streak ? " · 🔥 " + streak : ""),
    t("Stesse posizioni. Riesci a battermi?", "Same boards. Can you beat me?"), base + inviteCode(invite)].join("\n");
}
