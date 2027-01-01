"use client";
import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Check, Globe2, X} from "lucide-react";
import {labels, languageCodes, languages, type Language} from "@/lib/language";
import "./language-picker.css";

type Props = {language: Language; onSelect: (language: Language) => void};
export function LanguageList({language, onSelect}: Props) {
  return <div className="locale-list" role="group" aria-label={labels(language)("Lingua","Language")}>
    {languageCodes.map(code => <button type="button" key={code} lang={code}
      aria-pressed={language === code} onClick={() => onSelect(code)}>
      <b>{code.toUpperCase()}</b>{languages[code]}{code === language && <Check size={20} aria-hidden/>}
    </button>)}
  </div>;
}

function PickerDialog({language,onSelect,close}:Props & {close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = labels(language);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true});
    return ()=>dialog.close();
  },[]);
  return createPortal(<dialog className="locale-dialog" ref={ref} aria-labelledby="locale-title" onCancel={close}
    onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div>
      <header><Globe2 aria-hidden/><strong id="locale-title">{t("Lingua","Language")}</strong>
        <button type="button" onClick={close} aria-label={t("Chiudi","Close")}><X/></button></header>
      <LanguageList language={language} onSelect={code=>{onSelect(code);close();}}/>
    </div>
  </dialog>,document.body);
}

export function LanguagePicker(props:Props) {
  const [shown,show]=useState(false);
  const title=labels(props.language)("Cambia lingua","Change language");
  return <>
    <button type="button" className="locale-open" aria-label={title+" · "+languages[props.language]} title={title}
      aria-haspopup="dialog" aria-expanded={shown} onClick={()=>show(true)}>
      <Globe2 aria-hidden size={18}/><b>{props.language.toUpperCase()}</b>
    </button>
    {shown&&<PickerDialog {...props} close={()=>show(false)}/>}
  </>;
}
