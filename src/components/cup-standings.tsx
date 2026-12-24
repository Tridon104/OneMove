import { useState } from "react";
import { Check, Globe2, RefreshCw, Users } from "lucide-react";
import { Icon } from "./art/icon";
import { clock, weekDates, type CupTable } from "@/lib/cup";
import { labels, type Language } from "@/lib/language";
import { cupCrowns, type Progress } from "@/lib/progress";

export function WeeklyGoal({ progress, date }: { progress: Progress; date: string }) {
  const t = labels(progress.language);
  const days = weekDates(date);
  const stamps = cupCrowns(progress, date);
  const won = stamps >= 3;
  return <section className="panel weekly-goal">
    <div className="cup-section-title"><Icon name="crown"/><h2>{t("Tripla corona","Triple Crown")}</h2>
      <span>{won ? <Check size={18}/> : Math.min(3, stamps) + "/3"} · 120 XP</span>
    </div>
    <p>{won ? t("Hai conquistato la corona di questa settimana!", "You earned this week’s crown!") :
      t("Risolvi almeno 4 puzzle su 8 in tre giorni diversi questa settimana.",
        "Score 4/8 or better on three different days this week.")}</p>
    <div className="cup-days">
      {days.map((day,i) => {
        const done = progress.cup[day]?.hits >= 4;
        const name = t(["Lun","Mar","Mer","Gio","Ven","Sab","Dom"][i], ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]);
        return <div key={day} aria-current={day === date ? "date" : undefined} className={done ? "earned" : ""}>
          <div>{done ? <Icon name="crown"/> : Number(day.slice(-2))}</div>{name}
        </div>;
      })}
    </div>
  </section>;
}

export function Leaderboard({ table, language, refresh, pending }: {
  table: CupTable | null | undefined; language: Language; refresh: () => void; pending: boolean;
}) {
  const t = labels(language);
  const [period, setPeriod] = useState<"today" | "week" | "season" | "friends">("today");
  const board = table?.[period];
  const demo = !!board && board.rows.length === 0 && period !== "friends" && !!table;
  const day = table ? Math.floor(Date.parse(table.date + "T00:00:00Z") / 86400000) : 0;
  const names = ["Knight","Rook","Pico","Bishop","Chess","Pawn","Castle","Mate","Queen","Tempo","Endgame","Gambit"];
  const count = 5 + day % 6;
  const examples = Array.from({length: count}, (_, i) => ({
    name: names[(day + i) % names.length] + ((day * 17 + i * 31) % 997),
    rank: i + 1, mine: false, days: 1, hits: Math.max(1, 8 - Math.floor(i / 2)), ms: 24000 + i * 4700 + day % 1000,
  }));
  const rows = demo ? examples : board?.rows;
  const mine = board?.rows.find(r => r.mine);
  const hits = table?.week.rows.find(r => r.mine)?.hits ?? 0;
  const divisions = [t("Bronzo","Bronze"),t("Argento","Silver"),t("Oro","Gold"),t("Platino","Platinum"),
    t("Diamante","Diamond"),t("Maestro","Master"),t("Grande maestro","Grandmaster")];
  const level = Math.min(6, Math.floor(hits / 8));
  return <section className="panel standings" id="cup-rankings" tabIndex={-1} aria-labelledby="cup-ranking-label">
    <div className="cup-section-title">
      <Globe2/><h2 id="cup-ranking-label">{t("Classifica mondiale","World rankings")}</h2>
      <button className="icon-btn" disabled={pending} onClick={refresh} aria-label={t("Aggiorna classifica","Refresh rankings")}><RefreshCw size={18}/></button>
    </div>
    <div className="options">
      <button aria-pressed={period === "today"} onClick={() => setPeriod("today")}>{t("Oggi","Today")}</button>
      <button aria-pressed={period === "week"} onClick={() => setPeriod("week")}>{t("Settimana","This week")}</button>
      <button aria-pressed={period === "season"} onClick={() => setPeriod("season")}>{t("Mese","Month")}</button>
      {table?.friends && <button aria-pressed={period === "friends"} onClick={() => setPeriod("friends")}>{t("Amici","Friends")}</button>}
    </div>
    {table && <p className="division">{divisions[level]} · {hits} {t("punti settimanali","weekly points")}
      {level < 6 && " · " + ((level+1)*8-hits) + " → " + divisions[level+1]}</p>}
    {mine && board && board.total >= 30 && <p>Top {Math.ceil(100*mine.rank/board.total)}%</p>}
    <p>{period === "today" ? t("Conta il primo tentativo ufficiale. A parità di punti vince il tempo più basso.",
      "Your first ranked attempt counts. Faster time breaks a tie.") :
      period === "season" ? t("Stagione mensile · Somma dei punti ufficiali del mese.", "Monthly season · All ranked points this month.") :
      period === "friends" ? t("Il tuo gruppo privato da lunedì.", "Your private group since Monday.") :
      t("Punti ufficiali da lunedì. A parità vince il tempo migliore.", "Ranked points since Monday. Fastest total time wins ties.")}</p>
    {rows?.length ? <>
      <div className="cup-player-count"><Users size={15}/>{demo ? t("Classifica dimostrativa · Bot", "Sample rankings · Bots") : (board?.total ?? 0) + " " + (board?.total === 1 ? t("giocatore","player") : t("giocatori","players"))}</div>
      <ol className="cup-ranks">
        {rows.map((row,i) => (
          <li key={i} className={(row.mine ? "my-score " : "") + (i === 10 ? "near-me" : "")}>
            <span className="place" data-rank={row.rank}>{row.rank}</span>
            <div>{row.mine && <b>{t("Tu","You")} · </b>}{row.name}{demo && " · Bot"}
              <small>{period === "week" && row.days + t(" gg · ","d · ")}{clock(row.ms)}</small>
            </div>
            <strong>{row.hits}{period === "today" && <small>/8</small>}</strong>
          </li>
        ))}
      </ol>
    </> : <div className="cup-empty" role="status">
      <Icon name="trophy"/>
      {table === undefined ? t("Carico la classifica…","Loading the leaderboard…") : table === null ?
        t("Classifica non disponibile. Controlla la connessione.", "Rankings unavailable. Check your connection.") :
        t("Il podio è libero. Fai il primo punto in classifica!", "The podium is open. Score the first point in a ranked round!")}
    </div>}
  </section>;
}
