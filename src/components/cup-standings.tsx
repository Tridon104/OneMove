import { RATED_CUP_START } from "@/lib/schedule";
import { useState } from "react";
import { Check, Globe2, RefreshCw, Users } from "lucide-react";
import { Icon } from "./art/icon";
import { CUP_TOTAL, clock, exampleRankings, weekDates, type CupTable, type CupEntry } from "@/lib/cup";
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

export function Leaderboard({ table, language, refresh, pending, updatedAt }: {
  table: CupTable | null | undefined; language: Language; refresh: () => void; pending: boolean; updatedAt?:number;
}) {
  const t = labels(language);
  const [selectedPeriod, setPeriod] = useState<"today" | "week" | "season" | "friends">("today");
  const period = selectedPeriod==="friends"&&!table?.friends?"today":selectedPeriod;
  const board = table?.[period];
  const examples = table && period !== "friends" && board?.total === 0 ? exampleRankings(table.date) : null;
  const rows = examples ?? board?.rows;
  const mine = board?.rows.find(r => r.mine);
  const rated = !!table && table.date >= RATED_CUP_START;
  const weekly = table?.week.rows.find(r => r.mine);
  const points = (rated ? weekly?.points : weekly?.hits) ?? 0;
  const divisionSize = rated ? CUP_TOTAL : 8;
  const divisions = [t("Bronzo","Bronze"),t("Argento","Silver"),t("Oro","Gold"),t("Platino","Platinum"),
    t("Diamante","Diamond"),t("Maestro","Master"),t("Grande maestro","Grandmaster")];
  const level = Math.min(6, Math.floor(points / divisionSize));
  return <section className="panel standings" id="cup-rankings" tabIndex={-1} aria-labelledby="cup-ranking-label">
    <div className="cup-section-title">
      <Globe2/><h2 id="cup-ranking-label">{t("Classifica mondiale","World rankings")}</h2>
      <button className="icon-btn" disabled={pending} onClick={refresh} title={t("Aggiorna classifica","Refresh rankings")} aria-label={t("Aggiorna classifica","Refresh rankings")}><RefreshCw size={18} className={pending?"loading-spin":""}/></button>
    </div>
    <div className="options sliding-tabs">
      <button aria-pressed={period === "today"} onClick={() => setPeriod("today")}>{t("Oggi","Today")}</button>
      <button aria-pressed={period === "week"} onClick={() => setPeriod("week")}>{t("Settimana","This week")}</button>
      <button aria-pressed={period === "season"} onClick={() => setPeriod("season")}>{t("Mese","Month")}</button>
      {table?.friends && <button aria-pressed={period === "friends"} onClick={() => setPeriod("friends")}>{t("Amici","Friends")}</button>}
    </div>
    <p role="status" className="ranking-updated">{pending?t("Aggiornamento…","Refreshing…"):table===null?t("Aggiornamento non riuscito","Refresh failed"):updatedAt?t("Aggiornata alle ","Updated at ")+new Date(updatedAt).toLocaleTimeString(language,{hour:"2-digit",minute:"2-digit"}):""}</p>
    {table && period === "week" && <p className="division">{divisions[level]} · {points} {t("punti settimanali","weekly points")}
      {level < 6 && " · " + ((level+1)*divisionSize-points) + " → " + divisions[level+1]}</p>}
    {mine && board && board.total >= 30 && <p>Top {Math.ceil(100*mine.rank/board.total)}%</p>}
    <p>{period === "today" ? t("Conta il primo tentativo ufficiale. A parità di punti vince il tempo più basso.",
      "Your first ranked attempt counts. Faster time breaks a tie.") :
      period === "season" ? t("Stagione mensile · Somma dei punti ufficiali del mese.", "Monthly season · All ranked points this month.") :
      period === "friends" ? t("Il tuo gruppo privato da lunedì.", "Your private group since Monday.") :
      t("Punti ufficiali da lunedì. A parità vince il tempo migliore.", "Ranked points since Monday. Fastest total time wins ties.")}</p>
    {board && rows?.length ? <>
      {examples ? <div className="cup-examples">{t("DATI DI ESEMPIO · Giocatori fittizi", "SAMPLE DATA · Fictional players")}</div> :
      <div className="cup-player-count"><Users size={15}/>{board.total} {board.total === 1 ? t("giocatore","player") : t("giocatori","players")}</div>}
      <CupRows rows={rows} language={language} period={period} rated={rated}/>
    </> : <div className="cup-empty" role="status">
      <Icon name="trophy"/>
      {table === undefined ? t("Carico la classifica…","Loading the leaderboard…") : table === null ?
        t("Classifica non disponibile. Controlla la connessione.", "Rankings unavailable. Check your connection.") :
        t("Il podio è libero. Fai il primo punto in classifica!", "The podium is open. Score the first point in a ranked round!")}
    </div>}
  </section>;
}


export function CupRows({rows,language,period,rated}:{
  rows:CupEntry[]; language:Language; period:"today"|"week"|"season"|"friends"; rated:boolean;
}) {
  const t = labels(language);
  return <ol className="cup-ranks">
        {rows.map((row,i) => (
          <li key={i} className={(row.mine ? "my-score " : "") + (i === 10 ? "near-me" : "")}>
            <span className="place" data-rank={row.rank}>{row.rank}</span>
            <div>{row.mine && <b>{t("Tu","You")} · </b>}{row.name}
              <small>{period === "week" && row.days + t(" gg · ","d · ")}{clock(row.ms)}</small>
            </div>
            <strong>{rated ? row.points : row.hits}{rated ? <small> {t("pt","pts")}</small> : period === "today" && <small>/8</small>}</strong>
          </li>
        ))}
      </ol>;
}
