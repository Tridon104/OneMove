"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Chess, type Square } from "chess.js";
import {
  Award,
  Crown,
  Flame,
  Gift,
  Heart,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Puzzle } from "@/lib/puzzles";
import {
  applySolve,
  completeDaily,
  getProgressSnapshot,
  getServerProgressSnapshot,
  grantBadge,
  openDailyChest,
  parseProgress,
  saveProgress,
  subscribeProgress,
  type ChestReward,
  type DailyMark,
  type Progress,
} from "@/lib/progress";
import { BADGES, nextRank, rankForXp, THEMES } from "@/lib/rewards";
import { isWinningMove, solutionMove } from "@/lib/rules";
import {
  dailyPuzzles,
  formatDayLabel,
  rushPuzzles,
  todayKey,
} from "@/lib/schedule";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

type Screen = "home" | "play" | "collection";
type Mode = "daily" | "rush";

type Session = {
  mode: Mode;
  puzzles: Puzzle[];
  index: number;
  hearts: number;
  combo: number;
  bestCombo: number;
  score: number;
  solved: number;
  marks: DailyMark[];
  tries: number;
  selected: string | null;
  fen: string;
  lastMove: { from: string; to: string } | null;
  hint: { from: string; to: string } | null;
  message: string;
  shake: boolean;
  flash: boolean;
  locked: boolean;
};

function xpFor(puzzle: Puzzle, firstTry: boolean, combo: number) {
  const base = puzzle.difficulty * 12;
  return base + (firstTry ? 8 : 0) + Math.min(combo, 8) * 2;
}

function shareText(progress: Progress, dateKey: string) {
  const record = progress.daily[dateKey];
  const marks = record?.marks ?? [];
  const grid = marks
    .map((mark) => (mark === "first" ? "🟩" : mark === "retry" ? "🟨" : "⬛"))
    .join("");
  const rank = rankForXp(progress.xp);
  return `One Move · ${formatDayLabel(dateKey)}\n${grid}\nStreak ${progress.streak} · ${rank.title}`;
}

export function OneMoveApp() {
  const rawProgress = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getServerProgressSnapshot,
  );
  const ready = rawProgress !== "__server__";
  const progress = parseProgress(rawProgress === "__server__" ? "" : rawProgress);
  const [screen, setScreen] = useState<Screen>("home");
  const [session, setSession] = useState<Session | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [rankUp, setRankUp] = useState<string | null>(null);
  const [chest, setChest] = useState<ChestReward[] | null>(null);
  const [chestOpen, setChestOpen] = useState(false);
  const [result, setResult] = useState<"daily" | "rush" | null>(null);
  const dateKey = todayKey();
  const daily = useMemo(() => dailyPuzzles(dateKey), [dateKey]);
  const today = progress.daily[dateKey];
  const rank = rankForXp(progress.xp);
  const upcoming = nextRank(progress.xp);
  function update(mutator: (draft: Progress) => void) {
    const next = structuredClone(progress);
    mutator(next);
    saveProgress(next);
  }

  function toast(text: string) {
    setBanner(text);
    window.setTimeout(() => setBanner(null), 2200);
  }

  function startDaily() {
    if (today?.completed) {
      setScreen("home");
      setResult("daily");
      return;
    }
    setResult(null);
    setSession({
      mode: "daily",
      puzzles: daily,
      index: 0,
      hearts: 3,
      combo: 0,
      bestCombo: 0,
      score: 0,
      solved: 0,
      marks: [],
      tries: 0,
      selected: null,
      fen: daily[0].fen,
      lastMove: null,
      hint: null,
      message: daily[0].prompt,
      shake: false,
      flash: false,
      locked: false,
    });
    setScreen("play");
  }

  function startRush() {
    const puzzles = rushPuzzles(`${dateKey}-${Date.now()}`);
    setResult(null);
    setSession({
      mode: "rush",
      puzzles,
      index: 0,
      hearts: 3,
      combo: 0,
      bestCombo: 0,
      score: 0,
      solved: 0,
      marks: [],
      tries: 0,
      selected: null,
      fen: puzzles[0].fen,
      lastMove: null,
      hint: null,
      message: puzzles[0].prompt,
      shake: false,
      flash: false,
      locked: false,
    });
    setScreen("play");
  }

  function finishDaily(marks: DailyMark[]) {
    let unlocked: string[] = [];
    update((draft) => {
      unlocked = completeDaily(draft, dateKey, marks).unlocked;
    });
    playSound("win", progress.muted);
    if (unlocked.length) toast(`Badge unlocked: ${BADGES.find((b) => b.id === unlocked[0])?.name}`);
    setResult("daily");
  }

  function persistRush(current: Session) {
    update((draft) => {
      draft.rushesPlayed += 1;
      draft.bestRush = Math.max(draft.bestRush, current.solved);
      if (current.bestCombo >= 5) grantBadge(draft, "combo-5");
      if (current.bestCombo >= 10) grantBadge(draft, "combo-10");
      if (current.solved >= 10) grantBadge(draft, "rush-10");
      if (current.solved >= 20) grantBadge(draft, "rush-20");
    });
  }

  function finishRush(current: Session) {
    persistRush(current);
    playSound("win", progress.muted);
    setResult("rush");
  }

  function leaveSession() {
    if (!result && session?.mode === "rush" && session.solved > 0) persistRush(session);
    setSession(null);
    setResult(null);
    setScreen("home");
  }

  function goNext(current: Session, solvedNow: boolean) {
    const nextIndex = current.index + 1;
    if (current.mode === "daily") {
      const marks = current.marks;
      if (nextIndex >= current.puzzles.length || current.hearts <= 0) {
        setSession({ ...current, locked: true });
        finishDaily(marks);
        return;
      }
      const puzzle = current.puzzles[nextIndex];
      setSession({
        ...current,
        index: nextIndex,
        tries: 0,
        selected: null,
        fen: puzzle.fen,
        lastMove: null,
        hint: null,
        message: puzzle.prompt,
        shake: false,
        flash: false,
        locked: false,
      });
      return;
    }

    if (current.hearts <= 0 || nextIndex >= current.puzzles.length) {
      setSession({ ...current, locked: true });
      finishRush(current);
      return;
    }
    const puzzle = current.puzzles[nextIndex];
    setSession({
      ...current,
      index: nextIndex,
      tries: 0,
      selected: null,
      fen: puzzle.fen,
      lastMove: null,
      hint: null,
      message: solvedNow ? puzzle.prompt : puzzle.prompt,
      shake: false,
      flash: false,
      locked: false,
    });
  }

  function onSquare(square: string) {
    if (!session || session.locked || result) return;
    const puzzle = session.puzzles[session.index];
    let chess: Chess;
    try {
      chess = new Chess(session.fen);
    } catch {
      return;
    }
    const piece = chess.get(square as Square);

    if (!session.selected) {
      if (piece && piece.color === chess.turn()) {
        playSound("select", progress.muted);
        setSession({ ...session, selected: square });
      }
      return;
    }

    if (session.selected === square) {
      setSession({ ...session, selected: null });
      return;
    }

    if (piece && piece.color === chess.turn()) {
      playSound("select", progress.muted);
      setSession({ ...session, selected: square });
      return;
    }

    if (piece?.type === "k") {
      setSession({ ...session, selected: null });
      return;
    }

    const attempt = { from: session.selected, to: square };
    const verdict = isWinningMove(puzzle, attempt);
    if (verdict.reason === "illegal") {
      setSession({ ...session, selected: null });
      return;
    }

    const played = new Chess(session.fen);
    played.move(attempt);

    if (verdict.ok) {
      const firstTry = session.tries === 0;
      const combo = session.combo + 1;
      const gain = xpFor(puzzle, firstTry, combo);
      let ranked = false;
      let newRank = rank.title;
      let badges: string[] = [];
      update((draft) => {
        const outcome = applySolve(draft, puzzle.theme, gain);
        ranked = outcome.rankedUp;
        newRank = outcome.rank.title;
        badges = outcome.unlocked;
      });
      playSound(combo >= 3 ? "combo" : "good", progress.muted);
      if (ranked) {
        setRankUp(newRank);
        playSound("rank", progress.muted);
        window.setTimeout(() => setRankUp(null), 2400);
      } else if (badges[0]) {
        toast(`Badge unlocked: ${BADGES.find((b) => b.id === badges[0])?.name}`);
      } else {
        toast(`+${gain} XP`);
      }

      const next: Session = {
        ...session,
        fen: played.fen(),
        selected: null,
        lastMove: attempt,
        hint: null,
        combo,
        bestCombo: Math.max(session.bestCombo, combo),
        score: session.score + gain + combo * 10,
        solved: session.solved + 1,
        marks:
          session.mode === "daily"
            ? [...session.marks, firstTry ? "first" : "retry"]
            : session.marks,
        flash: true,
        locked: true,
        message: firstTry ? "Clean hit." : "Found it.",
      };
      setSession(next);
      window.setTimeout(() => goNext(next, true), 700);
      return;
    }

    playSound("bad", progress.muted);
    const hearts = session.hearts - 1;
    const tries = session.tries + 1;
    const answer = solutionMove(puzzle);

    if (session.mode === "daily" && tries < 2 && hearts > 0) {
      setSession({
        ...session,
        fen: puzzle.fen,
        selected: null,
        hearts,
        tries,
        combo: 0,
        shake: true,
        hint: null,
        message: "Not that one. Look again.",
      });
      window.setTimeout(() => {
        setSession((current) => (current ? { ...current, shake: false } : current));
      }, 350);
      return;
    }

    const next: Session = {
      ...session,
      fen: played.fen(),
      selected: null,
      lastMove: attempt,
      hearts,
      tries,
      combo: 0,
      shake: true,
      hint: answer,
      locked: true,
      marks: session.mode === "daily" ? [...session.marks, "miss"] : session.marks,
      message: puzzle.explain,
    };
    setSession(next);
    window.setTimeout(() => goNext({ ...next, shake: false }, false), 1400);
  }

  async function copyShare() {
    const text = shareText(progress, dateKey);
    try {
      await navigator.clipboard.writeText(text);
      toast("Result copied");
    } catch {
      toast(text);
    }
  }

  function claimChest() {
    let rewards: ChestReward[] = [];
    update((draft) => {
      rewards = openDailyChest(draft, dateKey);
    });
    if (rewards.length) {
      playSound("chest", progress.muted);
      setChest(rewards);
      setChestOpen(false);
      setResult(null);
      setSession(null);
      setScreen("home");
      const before = rankForXp(progress.xp);
      const gained = rewards.reduce((sum, reward) => sum + (reward.kind === "xp" ? reward.amount : 0), 0);
      const after = rankForXp(progress.xp + gained);
      if (after.id !== before.id) {
        setRankUp(after.title);
        playSound("rank", progress.muted);
        window.setTimeout(() => setRankUp(null), 2400);
      }
    }
  }

  if (!ready) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#101820] text-[#f4f7fb]">
        <p className="text-sm tracking-[0.2em] uppercase text-[#9bb0bc]/70">One Move</p>
      </main>
    );
  }

  const puzzle = session?.puzzles[session.index];

  return (
    <div className="min-h-dvh bg-[#101820] text-[#f4f7fb]">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-6 pt-4">
        <header className="mb-5 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setScreen("home")} className="text-left">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#9bb0bc]">Daily tactics</p>
            <h1 className="font-heading text-[28px] font-extrabold leading-none">One Move</h1>
          </button>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border-2 border-[#2c3d4a] bg-[#18242e] px-3 py-1.5 text-sm font-extrabold text-[#7cdb3a]">
              <Flame className="size-4" />
              {progress.streak}
            </div>
            <div className="flex items-center gap-1.5 rounded-full border-2 border-[#2c3d4a] bg-[#18242e] px-3 py-1.5 text-sm font-extrabold text-[#ffe566]">
              <Crown className="size-4" />
              {rank.title}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full text-[#d5e2ea] hover:bg-[#243440]"
              onClick={() => update((draft) => { draft.muted = !draft.muted; })}
              aria-label={progress.muted ? "Unmute" : "Mute"}
            >
              {progress.muted ? <VolumeX /> : <Volume2 />}
            </Button>
          </div>
        </header>

        {screen === "home" ? (
          <HomeScreen
            progress={progress}
            todayDone={Boolean(today?.completed)}
            chestReady={Boolean(today?.completed && !today.chestOpened)}
            rankTitle={rank.title}
            nextLabel={upcoming ? `${upcoming.minXp - progress.xp} XP to ${upcoming.title}` : "Top rank reached"}
            xp={progress.xp}
            nextXp={upcoming?.minXp ?? progress.xp}
            onDaily={startDaily}
            onRush={startRush}
            onCollection={() => setScreen("collection")}
            onChest={claimChest}
            onShare={copyShare}
          />
        ) : null}

        {screen === "collection" ? (
          <CollectionScreen
            progress={progress}
            onTheme={(id) => update((draft) => { draft.activeTheme = id; })}
            onTitle={(title) => update((draft) => { draft.activeTitle = title; })}
            onBack={() => setScreen("home")}
          />
        ) : null}

        {screen === "play" && session && puzzle ? (
          <section className="flex flex-1 flex-col gap-4">
            <div className="flex items-center justify-between text-sm font-extrabold text-[#d5e2ea]">
              <span>
                {session.mode === "daily" ? "Daily Five" : "Rush"} · {session.index + 1}
                {session.mode === "daily" ? "/5" : ""}
              </span>
              <span className="flex items-center gap-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={cn("size-5", i < session.hearts ? "fill-[#ff6b8a] text-[#ff6b8a]" : "text-[#2c3d4a]")}
                  />
                ))}
              </span>
            </div>
            <div className="rounded-[24px] border-2 border-[#2c3d4a] bg-[#18242e] px-4 py-3 shadow-[0_4px_0_#0b1218]">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#7cdb3a]">
                {puzzle.theme === "hanging" ? "Loose piece" : puzzle.theme === "mate" ? "Mate in one" : "Knight fork"}
              </p>
              <p className="mt-1 text-lg font-extrabold">{session.message}</p>
              <p className="mt-1 text-sm font-bold text-[#9bb0bc]">
                {new Chess(puzzle.fen).turn() === "w" ? "White" : "Black"} to move
                {session.combo > 1 ? ` · Combo x${session.combo}` : ""}
              </p>
            </div>
            <ChessBoard
              fen={session.fen}
              orientation={puzzle.fen.split(" ")[1] === "b" ? "b" : "w"}
              themeId={progress.activeTheme}
              selected={session.selected}
              lastMove={session.lastMove}
              hint={session.hint}
              shake={session.shake}
              flash={session.flash}
              locked={session.locked}
              onSquare={onSquare}
            />
            <div className="flex gap-2">
              <Button variant="secondary" className="h-12 flex-1 rounded-2xl text-base font-extrabold shadow-[0_4px_0_#0b1218]" onClick={leaveSession}>
                Leave
              </Button>
              {session.mode === "rush" ? (
                <div className="flex h-12 flex-1 items-center justify-center rounded-2xl border-2 border-[#2c3d4a] bg-[#18242e] text-sm font-extrabold">
                  Score {session.score}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {banner ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
            <div className="rounded-full bg-[#ffe566] px-4 py-2 text-sm font-extrabold text-[#10200a] shadow-lg">
              {banner}
            </div>
          </div>
        ) : null}

        <Dialog open={!progress.seenTutorial} onOpenChange={() => undefined}>
          <DialogContent className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] text-[#f4f7fb]" showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Find the one move</DialogTitle>
              <DialogDescription className="text-[#d5e2ea]/70">
                No clock. No opponent. No rating. Each board has one idea: win a loose piece, mate in one, or land a fork.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2 text-sm text-[#f4f7fb]/90">
              <li>Daily Five is the same for everyone today.</li>
              <li>Rush keeps going until you miss three times.</li>
              <li>Finish the daily to open a chest and grow your streak.</li>
            </ul>
            <Button
              className="h-12 rounded-2xl text-base font-extrabold shadow-[0_4px_0_#4aa31f]"
              onClick={() => update((draft) => { draft.seenTutorial = true; })}
            >
              Start seeing tactics
            </Button>
          </DialogContent>
        </Dialog>

        {rankUp ? (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
            <div className="rounded-[28px] border-2 border-[#7cdb3a] bg-[#18242e] px-6 py-4 text-center shadow-[0_6px_0_#0b1218]">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#7cdb3a]">Rank up</p>
              <p className="mt-1 text-2xl font-extrabold">You are now a {rankUp}</p>
              <p className="mt-1 text-sm text-[#d5e2ea]/70">The board is starting to listen.</p>
            </div>
          </div>
        ) : null}

        <Dialog
          open={result === "daily"}
          onOpenChange={(open) => {
            if (!open) {
              setResult(null);
              setSession(null);
              setScreen("home");
            }
          }}
        >
          <DialogContent className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] text-[#f4f7fb]">
            <DialogHeader>
              <DialogTitle>{today?.completed ? "Daily Five cleared" : "Daily run ended"}</DialogTitle>
              <DialogDescription className="text-[#d5e2ea]/70">
                {today?.completed
                  ? `Streak ${progress.streak}. Come back tomorrow for a new set.`
                  : "Three misses ends the daily. Rush is still open."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-center gap-2 text-2xl">
              {(today?.marks ?? session?.marks ?? []).map((mark, i) => (
                <span key={i}>{mark === "first" ? "🟩" : mark === "retry" ? "🟨" : "⬛"}</span>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {today?.completed && !today.chestOpened ? (
                <Button className="h-12 rounded-2xl text-base font-extrabold shadow-[0_4px_0_#4aa31f]" onClick={() => { setResult(null); claimChest(); }}>
                  <Gift /> Open daily chest
                </Button>
              ) : null}
              <Button variant="secondary" className="h-12 rounded-2xl text-base font-extrabold" onClick={copyShare}>
                <Share2 /> Copy result
              </Button>
              <Button variant="ghost" onClick={() => { setResult(null); setScreen("home"); setSession(null); }}>
                Back home
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog
          open={result === "rush"}
          onOpenChange={(open) => {
            if (!open) {
              setResult(null);
              setSession(null);
              setScreen("home");
            }
          }}
        >
          <DialogContent className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] text-[#f4f7fb]">
            <DialogHeader>
              <DialogTitle>Rush over</DialogTitle>
              <DialogDescription className="text-[#d5e2ea]/70">
                {session?.solved ?? 0} solved · best combo {session?.bestCombo ?? 0} · score {session?.score ?? 0}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-[#d5e2ea]/70">Personal best: {progress.bestRush} solves</p>
            {(session?.solved ?? 0) >= progress.bestRush && (session?.solved ?? 0) > 0 ? (
              <p className="text-sm font-extrabold text-[#7cdb3a]">New personal best.</p>
            ) : (
              <p className="text-sm font-extrabold text-[#ffe566]">So close. One more run.</p>
            )}
            <div className="flex flex-col gap-2">
              <Button className="h-12 rounded-2xl text-base font-extrabold shadow-[0_4px_0_#4aa31f]" onClick={startRush}>
                <RotateCcw /> Run it again
              </Button>
              <Button variant="ghost" onClick={() => { setResult(null); setScreen("home"); setSession(null); }}>
                Back home
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={Boolean(chest)} onOpenChange={() => setChest(null)}>
          <DialogContent className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] text-[#f4f7fb]">
            <DialogHeader>
              <DialogTitle>Daily chest</DialogTitle>
              <DialogDescription className="text-[#d5e2ea]/70">
                A small reward for showing up. Cosmetics only, no purchases.
              </DialogDescription>
            </DialogHeader>
            {!chestOpen ? (
              <button
                type="button"
                onClick={() => { setChestOpen(true); playSound("chest", progress.muted); }}
                className="mx-auto flex size-28 items-center justify-center rounded-[28px] bg-[#ffe566] text-5xl text-[#10200a] shadow-[0_6px_0_#c9a227] transition hover:scale-105 animate-[chest-bob_1.4s_ease-in-out_infinite]"
              >
                <Gift className="size-12" />
              </button>
            ) : (
              <div className="space-y-2">
                {chest?.map((reward, index) => (
                  <div
                    key={`${reward.label}-${index}`}
                    className="rounded-2xl border-2 border-[#2c3d4a] bg-[#243440] px-3 py-2 text-sm font-extrabold text-[#f4f7fb] animate-[reveal-pop_0.35s_ease-out_both]"
                    style={{ animationDelay: `${index * 160}ms` }}
                  >
                    {reward.label}
                  </div>
                ))}
              </div>
            )}
            <Button className="h-12 rounded-2xl text-base font-extrabold shadow-[0_4px_0_#4aa31f]" onClick={() => setChest(null)}>{chestOpen ? "Collect" : "Maybe later"}</Button>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function HomeScreen({
  progress,
  todayDone,
  chestReady,
  rankTitle,
  nextLabel,
  xp,
  nextXp,
  onDaily,
  onRush,
  onCollection,
  onChest,
  onShare,
}: {
  progress: Progress;
  todayDone: boolean;
  chestReady: boolean;
  rankTitle: string;
  nextLabel: string;
  xp: number;
  nextXp: number;
  onDaily: () => void;
  onRush: () => void;
  onCollection: () => void;
  onChest: () => void;
  onShare: () => void;
}) {
  const pct = Math.min(100, Math.round((xp / Math.max(nextXp, 1)) * 100));
  return (
    <div className="flex flex-1 flex-col gap-4">
      <section className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] p-5 shadow-[0_4px_0_#0b1218]">
        <p className="text-sm font-bold text-[#9bb0bc]">{progress.activeTitle}</p>
        <h2 className="mt-1 text-3xl font-extrabold">{rankTitle}</h2>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#243440]">
          <div className="h-full rounded-full bg-[#7cdb3a]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs font-bold text-[#9bb0bc]">{nextLabel}</p>
      </section>

      <section className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] p-5 shadow-[0_4px_0_#0b1218]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#7cdb3a]">Today</p>
            <h3 className="text-xl font-extrabold">Daily Five</h3>
            <p className="mt-1 text-sm font-bold text-[#9bb0bc]">
              Five positions. Same boards for everyone. About two minutes.
            </p>
          </div>
          <Sparkles className="text-[#ffe566]" />
        </div>
        <Button className="mt-4 h-12 w-full rounded-2xl bg-[#7cdb3a] text-base font-extrabold text-[#10200a] shadow-[0_4px_0_#4aa31f] hover:bg-[#8be64c]" onClick={onDaily}>
          <Play /> {todayDone ? "See today's result" : "Play today's five"}
        </Button>
        {chestReady ? (
          <Button variant="secondary" className="mt-2 h-12 w-full rounded-2xl text-base font-extrabold shadow-[0_4px_0_#0b1218]" onClick={onChest}>
            <Gift /> Open daily chest
          </Button>
        ) : null}
        {todayDone ? (
          <Button variant="ghost" className="mt-2 w-full text-[#d5e2ea]" onClick={onShare}>
            <Share2 /> Copy result
          </Button>
        ) : null}
      </section>

      <section className="rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] p-5 shadow-[0_4px_0_#0b1218]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#7cdb3a]">Endless</p>
            <h3 className="text-xl font-extrabold">Rush</h3>
            <p className="mt-1 text-sm font-bold text-[#9bb0bc]">
              Solve until you miss three. Combos, score, one more run.
            </p>
          </div>
          <Trophy className="text-[#ffe566]" />
        </div>
        <p className="mt-3 text-sm font-bold text-[#9bb0bc]">Best: {progress.bestRush} solves</p>
        <Button variant="secondary" className="mt-4 h-12 w-full rounded-2xl text-base font-extrabold shadow-[0_4px_0_#0b1218]" onClick={onRush}>
          Start Rush
        </Button>
      </section>

      <button
        type="button"
        onClick={onCollection}
        className="flex items-center justify-between rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] px-5 py-4 text-left shadow-[0_4px_0_#0b1218]"
      >
        <span>
          <span className="block text-sm font-extrabold">Cabinet</span>
          <span className="text-xs font-bold text-[#9bb0bc]">
            {progress.badges.length}/{BADGES.length} badges · {progress.unlockedThemes.length} boards
          </span>
        </span>
        <Award className="text-[#7cdb3a]" />
      </button>
    </div>
  );
}

function CollectionScreen({
  progress,
  onTheme,
  onTitle,
  onBack,
}: {
  progress: Progress;
  onTheme: (id: Progress["activeTheme"]) => void;
  onTitle: (title: string) => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold">Cabinet</h2>
        <Button variant="ghost" className="text-[#d5e2ea]" onClick={onBack}>
          Back
        </Button>
      </div>

      <section>
        <h3 className="mb-2 text-sm font-extrabold uppercase tracking-[0.16em] text-[#9bb0bc]">Boards</h3>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((theme) => {
            const unlocked = progress.unlockedThemes.includes(theme.id);
            return (
              <button
                key={theme.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onTheme(theme.id)}
                className={cn(
                  "rounded-2xl border-2 bg-[#18242e] p-3 text-left",
                  progress.activeTheme === theme.id ? "border-[#7cdb3a]" : "border-[#2c3d4a]",
                  !unlocked && "opacity-40",
                )}
              >
                <div className="mb-2 grid h-10 grid-cols-4 overflow-hidden rounded-md">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} style={{ background: i % 2 === 0 ? theme.light : theme.dark }} />
                  ))}
                </div>
                <p className="text-sm">{unlocked ? theme.name : "Locked"}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-extrabold uppercase tracking-[0.16em] text-[#9bb0bc]">Titles</h3>
        <div className="flex flex-wrap gap-2">
          {progress.unlockedTitles.map((title) => (
            <button
              key={title}
              type="button"
              onClick={() => onTitle(title)}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-sm font-bold",
                progress.activeTitle === title ? "border-[#7cdb3a] bg-[#7cdb3a]/15" : "border-[#2c3d4a]",
              )}
            >
              {title}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-extrabold uppercase tracking-[0.16em] text-[#9bb0bc]">Badges</h3>
        <div className="space-y-2">
          {BADGES.map((badge) => {
            const earned = progress.badges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={cn(
                  "rounded-2xl border-2 px-4 py-3",
                  earned ? "border-[#7cdb3a]/50 bg-[#7cdb3a]/10" : "border-[#2c3d4a] opacity-50",
                )}
              >
                <p className="font-extrabold">{badge.name}</p>
                <p className="text-sm font-bold text-[#9bb0bc]">{badge.detail}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
