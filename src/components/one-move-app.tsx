"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, ChevronRight, Languages, Share2, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Header, Home, dayLabel, type Screen } from "./home";
import { Cabinet } from "./cabinet";
import { PlayScreen } from "./play";
import { Modal } from "./modal";
import { Chest } from "./art/chest";
import { Pico } from "./art/pico";
import { Icon } from "./art/icon";
import { labels, localName, type Language } from "@/lib/language";
import { claimMission, type Mission } from "@/lib/missions";
import { getProgressSnapshot, getServerProgressSnapshot, loadProgress, openDailyChest,
  parseProgress, saveProgress, subscribeProgress, type ChestReward, type Progress } from "@/lib/progress";
import { rankForXp } from "@/lib/rewards";
import { dailyPuzzles, rushPuzzles, todayKey, trainingPuzzles } from "@/lib/schedule";
import { countWins, startRun, type Run } from "@/lib/session";
import { playSound } from "@/lib/sound";

type Panel = "training" | "settings" | "chest" | "result" | null;

function subscribeDay(refresh: () => void) {
  const timer = window.setInterval(refresh, 30000);
  window.addEventListener("focus", refresh);
  return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
}

function Training({ language, start }: { language: Language; start: (puzzles: Run["puzzles"]) => void }) {
  const [side, setSide] = useState<"w" | "b" | "any">("any");
  const t = labels(language);
  const choices = [
    ["hanging", "star", t("Pezzo indifeso", "Undefended piece")],
    ["mate", "crown", t("Matto in una", "Mate in one")],
    ["fork", "target", t("Doppio di cavallo", "Knight fork")],
  ] as const;
  return <>
    <p>{t("Scegli il colore e una tattica. Hai 5 puzzle e tentativi illimitati.", "Choose your side and tactic. Try five puzzles with unlimited retries.")}</p>
    <div className="options">
      {(["any", "w", "b"] as const).map((id, i) =>
        <button key={id} aria-pressed={side === id} onClick={() => setSide(id)}>{[t("Misto","Mixed"),t("Bianco","White"),t("Nero","Black")][i]}</button>)}
    </div>
    {choices.map(([id, icon, name]) =>
      <button key={id} className="action light choice" onClick={() => start(trainingPuzzles(id, side, String(Date.now())))}>
        <Icon name={icon} />{name}<ChevronRight />
      </button>)}
  </>;
}

function saveSettings(changes: Partial<Progress>) {
  saveProgress({ ...loadProgress(), ...changes });
}

function Settings({ progress }: { progress: Progress }) {
  const t = labels(progress.language);
  return <>
    <div className="setting"><Languages/>{t("Lingua", "Language")}
      <div className="options">{(["it","en"] as const).map(lang =>
        <button key={lang} aria-pressed={lang === progress.language} onClick={() => saveSettings({language:lang})}>
          {lang.toUpperCase()}
        </button>)}</div>
    </div>
    {(["muted","reducedMotion"] as const).map(pref => {
      const sound = pref === "muted";
      const active = !progress[pref];
      return <button key={pref} className="setting" role="switch" aria-checked={active}
        onClick={() => { saveSettings({ [pref]: active }); if (sound) playSound("hint", active); }}>
        {sound ? active ? <Volume2 /> : <VolumeX /> : <Sparkles />}
        {sound ? t("Suoni","Sound") : t("Animazioni", "Animations")}<span className="switch" />
      </button>;
    })}
    <p>{t("I progressi restano in questo browser. Le sfide e le missioni cambiano a mezzanotte UTC.",
      "Your progress stays in this browser. Quests and puzzles refresh at midnight UTC.")}</p>
  </>;
}

export function OneMoveApp() {
  const raw = useSyncExternalStore(subscribeProgress, getProgressSnapshot, getServerProgressSnapshot);
  const date = useSyncExternalStore(subscribeDay, todayKey, () => "");
  const progress = parseProgress(raw);
  const language = progress.language;
  const t = labels(language);
  const [screen, setScreen] = useState<Screen>("home");
  const [panel, setPanel] = useState<Panel>(null);
  const [game, setGame] = useState<Run | null>(null);
  const [result, setResult] = useState<Run | null>(null);
  const [loot, setLoot] = useState<ChestReward[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.still = String(progress.reducedMotion);
  }, [language, progress.reducedMotion]);
  useEffect(() => {
    if (!note) return;
    const timeout = window.setTimeout(() => setNote(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [note]);

  function navigate(to: Screen) {
    setScreen(to);
    setGame(null);
    setPanel(null);
    window.scrollTo(0, 0);
  }

  function start(mode: Run["mode"], puzzles: Run["puzzles"]) {
    const run = startRun(mode, puzzles, loadProgress(), date);
    navigate("home");
    setNote("");
    if (run.index >= puzzles.length) showResult(run);
    else setGame(run);
  }

  function showResult(run: Run) {
    navigate("home");
    setResult(run);
    setPanel("result");
  }

  function rush() {
    start("rush", rushPuzzles(String(Date.now())));
  }

  function announceReward(draft: Progress, title: string) {
    saveProgress(draft);
    const rank = rankForXp(draft.xp);
    const promoted = rank.id !== rankForXp(progress.xp).id;
    setNote(promoted ? t("Nuovo livello · ", "Level up · ") + localName(rank.title, language) : title);
    playSound(promoted ? "rank" : "good", draft.muted);
  }

  function collect(mission: Mission) {
    const draft = loadProgress();
    if (claimMission(draft, date, mission)) announceReward(draft, `+${mission.xp} XP`);
  }

  const day = panel === "result" && result ? result.date : date;
  const record = progress.daily[day];
  function chest() {
    setLoot([]);
    setPanel("chest");
  }

  function reveal() {
    const draft = loadProgress();
    const rewards = openDailyChest(draft, day);
    if (!rewards.length) return;
    saveProgress(draft);
    playSound("chest", draft.muted);
    setLoot(rewards);
  }

  async function share(run: Run) {
    const grid = run.marks.map(mark => mark === "first" ? "🟩" : mark === "retry" ? "🟨" : "⬛").join("");
    const text = `OneMove · ${dayLabel(run.date, language)}\n${grid}\n${localName(rankForXp(progress.xp).title,language)} · ${progress.streak} 🔥`;
    try {
      if (navigator.share) await navigator.share({text});
      else {
        await navigator.clipboard.writeText(text);
        setNote(t("Risultato copiato","Result copied"));
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setNote(text);
    }
  }

  if (!date || raw === "__server__") return <main className="arena"><p className="brand">One<span>Move</span></p></main>;
  if (game) return <PlayScreen initial={game} progress={progress} onLeave={() => navigate("home")} onFinish={showResult} />;

  const titles = {
    settings: t("Impostazioni","Settings"),
    training: t("Allenamento","Training"),
    chest: loot.length ? t("Premi sbloccati!", "Rewards unlocked!") : t("Forziere del giorno", "Daily chest"),
    result: result?.mode === "rush" ? t("Fine Rush", "Rush complete") : t("Ce l’hai fatta!", "You did it!"),
  };
  return <>
    <Header progress={progress} screen={screen} navigate={navigate} settings={() => setPanel("settings")} />
    <main className="wrap content" key={screen}>
      {screen === "home" ?
        <Home progress={progress} date={date} daily={() => start("daily", dailyPuzzles(date))} rush={rush}
          training={() => setPanel("training")} claim={collect} profile={() => navigate("awards")} chest={chest}/> :
        <Cabinet progress={progress} screen={screen} save={saveSettings} />}
    </main>
    {panel && <Modal title={titles[panel]} closeLabel={t("Chiudi", "Close")} onClose={() => setPanel(null)}>
      {panel === "settings" && <Settings progress={progress} />}
      {panel === "training" && <Training language={language} start={puzzles => start("training", puzzles)} />}
      {panel === "result" && result && <>
        <div className="finish-bird"><Pico mood={countWins(result) ? "cheer" : "think"} /></div>
        <div className="summary">
          <div><strong>{countWins(result)}</strong>{t("Risolti", "Solved")}</div>
          <div><strong>{result.xp}</strong>XP</div>
          <div><strong>{result.mode === "rush" ? result.score : result.marks.filter(m => m === "first").length}</strong>
            {result.mode === "rush" ? t("Punti", "Score") : t("Al primo colpo", "First try")}</div>
        </div>
        {result.mode === "daily" ? <>
          {record?.completed && !record.chestOpened && <button className="action" onClick={chest}>{t("Apri il forziere", "Open chest")}</button>}
          <button className="action light" onClick={() => share(result)}><Share2 />{t("Condividi", "Share")}</button>
        </> : <>
          {result.mode === "rush" && <p>{t("Record personale", "Personal best")} · {progress.bestRush}</p>}
          <button className="action" onClick={result.mode === "rush" ? rush : () => setPanel("training")}>{t("Gioca ancora", "Play again")}</button>
        </>}
        <button className="plain-btn" onClick={() => navigate("home")}>{t("Torna alla home", "Go home")}</button>
      </>}
      {panel === "chest" && <>
        <div className="treasure"><Chest open={!!record?.chestOpened} /></div>
        {loot.length ? <>
          {loot.map((item, index) => <div key={index} className="prize"><Check />{localName(item.label, language)}</div>)}
          <button className="action" onClick={() => navigate("collection")}>{t("Vai alla collezione", "See collection")}</button>
        </> : record?.chestOpened ? <p>{t("Premi già raccolti. Trovi le personalizzazioni nella collezione.", "Already claimed. Find your cosmetics in the collection.")}</p> :
          record?.completed ? <button className="action" onClick={reveal}>{t("Scopri i premi", "Reveal rewards")}</button> :
          <><p>{t("Risolvi i cinque puzzle del giorno per ottenere 50 XP e un premio.", "Solve all five daily puzzles to unlock 50 XP and a prize.")}</p>
            <button className="action" onClick={() => start("daily",dailyPuzzles(date))}>{t("Vai alla sfida", "Play Daily Five")}</button></>}
      </>}
      {note && <p role="status" className="copy-note">{note}</p>}
    </Modal>}
    {note && !panel && <div role="status" className="notice">{note}</div>}
  </>;
}
