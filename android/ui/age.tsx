import {LanguagePicker} from "@/components/language-picker";
import {asLanguage,labels} from "@/lib/language";
import {useState} from "react";
import {Pico} from "@/components/art/pico";
import {Brand} from "@/components/brand";
import {Check, ShieldCheck} from "lucide-react";

export function AgeScreen(){
  const [language,setLanguage]=useState(()=>asLanguage(new URLSearchParams(location.search).get("ui")));
  const [band,choose]=useState("");
  const blocked=new URLSearchParams(location.search).get("mode")==="blocked";
  const t=labels(language);
  return <main className="age-screen" lang={language}>
    <div className="age-box">
      <div className="age-brand"><Brand/><LanguagePicker language={language} onSelect={setLanguage}/></div>
      <Pico mood="wave"/>
      <section>
        {blocked?<><h1>{t("ChessFive dai 13 anni","ChessFive is for ages 13+")}</h1>
          <p>{t("Per ora non puoi giocare. La scelta resta solo su questo dispositivo e ti verrà chiesta di nuovo tra un anno.","You can’t play just yet. Your choice stays on this device. We’ll ask again in a year.")}</p></>:<>
          <h1 id="age-title">{t("Quanti anni hai?","How old are you?")}</h1>
          <p>{t("Scegli la tua fascia d’età per continuare.","Choose your age group to continue.")}</p>
          <div className="age-options" role="group" aria-labelledby="age-title">
            {[["blocked",t("Meno di 13","Under 13")],["teen","13–17"],["adult","18+"]].map(([value,label])=>
              <button key={value} aria-pressed={band===value} onClick={()=>choose(value)}>{label}{band===value&&<Check size={20}/>}</button>)}
          </div>
          <button className="action" disabled={!band} onClick={()=>location.replace("/choose/"+band+"?ui="+(language))}>{t("Continua","Continue")}</button>
          <small><ShieldCheck size={20}/>{t("La scelta rimane sul dispositivo per un anno. Non chiediamo la tua data di nascita.","Your choice stays on this device for one year. We don't ask for your birthday.")}</small>
        </>}
      </section>
    </div>
  </main>;
}
