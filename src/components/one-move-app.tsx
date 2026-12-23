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
import { Badge } from "@/components/ui/badge";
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
      <main className="flex min-h-dvh items-center justify-center bg-[#14110e] text-amber-50">
        <p className="text-sm tracking-[0.2em] uppercase text-amber-200/70">One Move</p>
      </main>
    );
  }

  const puzzle = session?.puzzles[session.index];

  return (
    <div className="min-h-dvh bg-[#14110e] text-amber-50">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-6 pt-4">
        <header className="mb-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setScreen("home")} className="text-left">
            <p className="text-[11px] uppercase tracking-[0.24em] text-amber-200/60">Daily tactics</p>
            <h1 className="font-heading text-2xl font-semibold">One Move</h1>
          </button>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-amber-100/10 text-amber-100">
              <Flame className="size-3" />
              {progress.streak}
            </Badge>
            <Badge variant="secondary" className="bg-amber-100/10 text-amber-100">
              <Crown className="size-3" />
              {rank.title}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="text-amber-100 hover:bg-white/10"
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
            <div className="flex items-center justify-between text-sm text-amber-100/80">
              <span>
                {session.mode === "daily" ? "Daily Five" : "Rush"} · {session.index + 1}
                {session.mode === "daily" ? "/5" : ""}
              </span>
              <span className="flex items-center gap-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={cn("size-4", i < session.hearts ? "fill-rose-400 text-rose-400" : "text-white/20")}
                  />
                ))}
              </span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.18em] text-amber-200/60">
                {puzzle.theme === "hanging" ? "Loose piece" : puzzle.theme === "mate" ? "Mate in one" : "Knight fork"}
              </p>
              <p className="mt-1 text-lg font-medium">{session.message}</p>
              <p className="mt-1 text-sm text-amber-100/60">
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
              onSquare={onSquare}
            />
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={leaveSession}>
                Leave
              </Button>
              {session.mode === "rush" ? (
                <div className="flex flex-1 items-center justify-center rounded-lg bg-white/5 text-sm">
                  Score {session.score}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {banner ? (
          <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center">
            <div className="rounded-full bg-amber-200 px-4 py-2 text-sm font-medium text-zinc-950 shadow-lg">
              {banner}
            </div>
          </div>
        ) : null}

        <Dialog open={!progress.seenTutorial} onOpenChange={() => undefined}>
          <DialogContent className="bg-[#1d1814] text-amber-50" showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Find the one move</DialogTitle>
              <DialogDescription className="text-amber-100/70">
                No clock. No opponent. No rating. Each board has one idea: win a loose piece, mate in one, or land a fork.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2 text-sm text-amber-50/90">
              <li>Daily Five is the same for everyone today.</li>
              <li>Rush keeps going until you miss three times.</li>
              <li>Finish the daily to open a chest and grow your streak.</li>
            </ul>
            <Button
              onClick={() => update((draft) => { draft.seenTutorial = true; })}
            >
              Start seeing tactics
            </Button>
          </DialogContent>
        </Dialog>

        {rankUp ? (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
            <div className="rounded-3xl border border-amber-200/30 bg-[#1d1814] px-6 py-4 text-center shadow-2xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-amber-200/70">Rank up</p>
              <p className="mt-1 text-2xl font-semibold">You are now a {rankUp}</p>
              <p className="mt-1 text-sm text-amber-100/70">The board is starting to listen.</p>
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
          <DialogContent className="bg-[#1d1814] text-amber-50">
            <DialogHeader>
              <DialogTitle>{today?.completed ? "Daily Five cleared" : "Daily run ended"}</DialogTitle>
              <DialogDescription className="text-amber-100/70">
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
                <Button onClick={() => { setResult(null); claimChest(); }}>
                  <Gift /> Open daily chest
                </Button>
              ) : null}
              <Button variant="secondary" onClick={copyShare}>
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
          <DialogContent className="bg-[#1d1814] text-amber-50">
            <DialogHeader>
              <DialogTitle>Rush over</DialogTitle>
              <DialogDescription className="text-amber-100/70">
                {session?.solved ?? 0} solved · best combo {session?.bestCombo ?? 0} · score {session?.score ?? 0}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-amber-100/70">Personal best: {progress.bestRush} solves</p>
            {(session?.solved ?? 0) >= progress.bestRush && (session?.solved ?? 0) > 0 ? (
              <p className="text-sm text-amber-200">New personal best.</p>
            ) : (
              <p className="text-sm text-amber-200">So close. One more run.</p>
            )}
            <div className="flex flex-col gap-2">
              <Button onClick={startRush}>
                <RotateCcw /> Run it again
              </Button>
              <Button variant="ghost" onClick={() => { setResult(null); setScreen("home"); setSession(null); }}>
                Back home
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={Boolean(chest)} onOpenChange={() => setChest(null)}>
          <DialogContent className="bg-[#1d1814] text-amber-50">
            <DialogHeader>
              <DialogTitle>Daily chest</DialogTitle>
              <DialogDescription className="text-amber-100/70">
                A small reward for showing up. Cosmetics only, no purchases.
              </DialogDescription>
            </DialogHeader>
            {!chestOpen ? (
              <button
                type="button"
                onClick={() => { setChestOpen(true); playSound("chest", progress.muted); }}
                className="mx-auto flex size-28 items-center justify-center rounded-3xl bg-amber-300 text-5xl text-zinc-950 shadow-lg transition hover:scale-105 animate-[chest-bob_1.4s_ease-in-out_infinite]"
              >
                <Gift className="size-12" />
              </button>
            ) : (
              <div className="space-y-2">
                {chest?.map((reward, index) => (
                  <div
                    key={`${reward.label}-${index}`}
                    className="rounded-xl border border-amber-200/30 bg-amber-100/10 px-3 py-2 text-sm text-amber-50 animate-[reveal-pop_0.35s_ease-out_both]"
                    style={{ animationDelay: `${index * 160}ms` }}
                  >
                    {reward.label}
                  </div>
                ))}
              </div>
            )}
            <Button onClick={() => setChest(null)}>{chestOpen ? "Collect" : "Maybe later"}</Button>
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
      <section className="rounded-3xl border border-white/10 bg-gradient-to-b from-amber-200/10 to-transparent p-5">
        <p className="text-sm text-amber-100/70">{progress.activeTitle}</p>
        <h2 className="mt-1 text-3xl font-semibold">{rankTitle}</h2>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-amber-300" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-amber-100/60">{nextLabel}</p>
      </section>

      <section className="rounded-3xl border border-amber-200/20 bg-[#1d1814] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-amber-200/60">Today</p>
            <h3 className="text-xl font-semibold">Daily Five</h3>
            <p className="mt-1 text-sm text-amber-100/70">
              Five positions. Same boards for everyone. About two minutes.
            </p>
          </div>
          <Sparkles className="text-amber-300" />
        </div>
        <Button className="mt-4 w-full bg-amber-300 text-zinc-950 hover:bg-amber-200" onClick={onDaily}>
          <Play /> {todayDone ? "See today's result" : "Play today's five"}
        </Button>
        {chestReady ? (
          <Button variant="secondary" className="mt-2 w-full" onClick={onChest}>
            <Gift /> Open daily chest
          </Button>
        ) : null}
        {todayDone ? (
          <Button variant="ghost" className="mt-2 w-full text-amber-100" onClick={onShare}>
            <Share2 /> Copy result
          </Button>
        ) : null}
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-amber-200/60">Endless</p>
            <h3 className="text-xl font-semibold">Rush</h3>
            <p className="mt-1 text-sm text-amber-100/70">
              Solve until you miss three. Combos, score, one more run.
            </p>
          </div>
          <Trophy className="text-amber-300" />
        </div>
        <p className="mt-3 text-sm text-amber-100/60">Best: {progress.bestRush} solves</p>
        <Button variant="secondary" className="mt-4 w-full" onClick={onRush}>
          Start Rush
        </Button>
      </section>

      <button
        type="button"
        onClick={onCollection}
        className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 px-5 py-4 text-left"
      >
        <span>
          <span className="block text-sm font-medium">Cabinet</span>
          <span className="text-xs text-amber-100/60">
            {progress.badges.length}/{BADGES.length} badges · {progress.unlockedThemes.length} boards
          </span>
        </span>
        <Award className="text-amber-300" />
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
        <h2 className="text-2xl font-semibold">Cabinet</h2>
        <Button variant="ghost" className="text-amber-100" onClick={onBack}>
          Back
        </Button>
      </div>

      <section>
        <h3 className="mb-2 text-sm uppercase tracking-[0.16em] text-amber-200/60">Boards</h3>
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
                  "rounded-2xl border p-3 text-left",
                  progress.activeTheme === theme.id ? "border-amber-300" : "border-white/10",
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
        <h3 className="mb-2 text-sm uppercase tracking-[0.16em] text-amber-200/60">Titles</h3>
        <div className="flex flex-wrap gap-2">
          {progress.unlockedTitles.map((title) => (
            <button
              key={title}
              type="button"
              onClick={() => onTitle(title)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                progress.activeTitle === title ? "border-amber-300 bg-amber-300/10" : "border-white/10",
              )}
            >
              {title}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm uppercase tracking-[0.16em] text-amber-200/60">Badges</h3>
        <div className="space-y-2">
          {BADGES.map((badge) => {
            const earned = progress.badges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={cn(
                  "rounded-2xl border px-4 py-3",
                  earned ? "border-amber-200/30 bg-amber-200/10" : "border-white/10 opacity-50",
                )}
              >
                <p className="font-medium">{badge.name}</p>
                <p className="text-sm text-amber-100/60">{badge.detail}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
