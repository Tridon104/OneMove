import { Check, LockKeyhole } from "lucide-react";
import { Profile } from "./home";
import type { Progress } from "@/lib/progress";
import { labels, localName } from "@/lib/language";
import { BADGES, THEMES } from "@/lib/rewards";
import { Icon } from "./art/icon";

type Props = { progress: Progress; screen: "awards" | "collection"; save: (next: Partial<Progress>) => void };
export function Cabinet({progress, screen, save}: Props) {
  const lang = progress.language;
  const t = labels(lang);
  return screen === "awards" ? <div className="cabinet">
    <Profile progress={progress} />
    <h2>{t("Medaglie","Badges")} · {progress.badges.length}/{BADGES.length}</h2>
    <div className="cabinet-items">{BADGES.map(badge =>
      <div key={badge.id} className="panel badge-item">
        {progress.badges.includes(badge.id) ? <Icon name="trophy" /> : <LockKeyhole />}
        <div><strong>{badge.name}</strong><p>{badge.detail}</p></div>
      </div>)}</div>
  </div> : <div className="cabinet">
    <h2>{t("Scacchiere", "Boards")}</h2>
    <p>{t("Apri i forzieri per trovare nuovi colori e titoli.", "Open chests to find new boards and titles.")}</p>
    <div className="cabinet-items">{THEMES.map(theme => {
      const locked = !progress.unlockedThemes.includes(theme.id);
      return <button key={theme.id} disabled={locked} aria-pressed={theme.id === progress.activeTheme}
        className="panel board-option" onClick={() => save({activeTheme: theme.id})}>
        <div className="swatch">
          {Array.from({ length: 8 },(_, n) => <i key={n} style={{ background: (n + Math.floor(n / 4)) % 2 ? theme.dark : theme.light }}/>)}
        </div>
        {localName(theme.name,lang)} {locked ? <LockKeyhole /> : theme.id === progress.activeTheme && <Check/>}
      </button>;
    })}</div>
    <h2>{t("Titoli", "Titles")}</h2>
    <div className="cabinet-items">{progress.unlockedTitles.map(name =>
      <button className="panel board-option" key={name} aria-pressed={progress.activeTitle === name}
        onClick={() => save({activeTitle:name})}>{localName(name,lang)}{name === progress.activeTitle && <Check/>}</button>)}</div>
  </div>;
}
