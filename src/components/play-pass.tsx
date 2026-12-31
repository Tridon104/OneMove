import {measure} from "@/lib/metrics";
import {useEffect,useRef,useState} from "react";
import {labels,type Language} from "@/lib/language";
import type {CloudState} from "./cloud";

interface StorePort {
  postMessage:(value:string)=>void;
  onmessage:((message:MessageEvent<string>)=>void)|null;
}
export function PlayOffer({cloud,language,member,account,collection}:{
  cloud:CloudState;language:Language;member:boolean;account:()=>void;collection:()=>void;
}){
  const t=labels(language);
  const {user,offline,mismatch}=cloud;
  const id=(cloud.verified??!offline)&&!mismatch&&user?.playReady?user.id:undefined;
  const [attempt,retry]=useState(0);
  useEffect(()=>{window.dispatchEvent(new Event("cf-refresh"));},[attempt]);
  const purchasing=useRef(false);
  const [price,setPrice]=useState("");
  const [status,setStatus]=useState("");
  const port=typeof window!=="undefined"?(window as Window&{ChessFiveBilling?:StorePort}).ChessFiveBilling:undefined;
  const available=id&&port;
  const canBuy=available&&!member&&!user?.play&&(user?.plan==="off"||user?.plan==="available");
  useEffect(()=>{
    setPrice("");
    setStatus("");
    if(!id||!port)return;
    let live=true;
    const timeout=setTimeout(()=>{if(canBuy)setStatus("unavailable");},12000);
    port.onmessage=({data})=>{
      clearTimeout(timeout);
      if(data.startsWith("price:")){setPrice(data.slice(6));setStatus("");return;}
      if(!data.startsWith("receipt:")){purchasing.current=false;setStatus(data);return;}
      const bought=purchasing.current;
      purchasing.current=false;
      setStatus("checking");
      void fetch("/api/cup/account",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id,action:"playReceipt",purchase:data.slice(8)}),signal:AbortSignal.timeout(25000)})
        .then(r=>{
          if(live)setStatus(r.ok?"ok":"error");
          if(r.ok&&bought&&!user?.playTest)measure("playActivated",true);
          if(r.ok)window.dispatchEvent(new Event("cf-refresh"));
        }).catch(()=>{if(live)setStatus("error");});
    };
    if(canBuy)port.postMessage("price:"+id);
    return ()=>{clearTimeout(timeout);live=false;port.onmessage=null;};
  },[port,id,canBuy,attempt,user?.playTest]);
  const busy=status==="busy"||status==="checking";
  useEffect(()=>{
    if(!busy)return;
    const timeout=setTimeout(()=>setStatus("error"),120000);
    return ()=>clearTimeout(timeout);
  },[busy]);
  function request(action:string){
    if(!available)return;
    purchasing.current=action==="buy";
    if(purchasing.current)measure("playCheckout");
    if(action!=="manage")setStatus("busy");
    port.postMessage(action==="manage"?action:action+":"+id);
  }
  return <div className="premium-native">
    {member?<><p>{t("I vantaggi sono attivi su questo dispositivo.","Your benefits are active on this device.")}</p>
      <button className="action" onClick={collection}>{t("Personalizza Pico","Customise Pico")}</button></>:
      !user?.id||mismatch?<><p>{t("Hai già Premium? Accedi per ritrovare i tuoi vantaggi.","Already a member? Sign in to restore your benefits.")}</p>
      <button className="action" onClick={account}>{t("Verifica account","Check account")}</button></>:
      canBuy&&price?<><button className="action" disabled={busy} onClick={()=>request("buy")}>{t("Abbonati","Subscribe")} · {price}{t("/mese","/month")}</button>
      <p>{t("Rinnovo automatico ogni mese. Puoi disdire da Google Play prima del rinnovo.","Renews monthly. Cancel in Google Play before renewal.")}</p></>:
      <><p role="status">{!cloud.verified&&offline?t("Connessione all’account interrotta. Verifica la rete.","Account connection lost. Check your network."):
        !user.playReady?user.playTest?t("Questo account di gioco non è abilitato al test. Verifica l’email nel profilo.","This game account is outside the test. Check your profile email."):t("Acquisti sospesi dal server.","Purchases are paused on the server."):
        !port?t("Aggiorna ChessFive da Google Play e Android System WebView.","Update ChessFive from Google Play and Android System WebView."):
        !canBuy?t("Verifica lo stato dell’abbonamento esistente prima di riprovare.","Check your existing subscription before trying again."):
        status==="error"||status==="unavailable"?t("Google Play non ha restituito il piano mensile. Verifica l’account usato per installare il gioco.","Monthly plan missing from Play. Check the account used to install the game."):
        t("Cerco il prezzo su Google Play…","Getting the price from Google Play…")}</p>
        <button className="plain-btn" disabled={busy} onClick={()=>retry(i=>i+1)}>{t("Riprova","Retry")}</button></>}
    {canBuy&&price&&user?.playTest&&<p>{t("Test interno · Conferma solo con la carta di prova di Google.","Internal test · Confirm only with a Google test card.")}</p>}
    {available&&user?.play&&<button className="plain-btn" onClick={()=>request("manage")}>{t("Gestisci su Google Play","Manage on Google Play")}</button>}
    {available&&!member&&<button className="plain-btn" disabled={busy} onClick={()=>request("restore")}>{t("Ripristina acquisti","Restore purchases")}</button>}
    <div role="status">{busy?t("Verifica in corso…","Checking…"):
      status==="pending"?t("Pagamento in attesa. Quando è completato, usa Ripristina acquisti.","Payment pending. Use Restore purchases after payment completes."):
      status==="empty"?t("Nessun abbonamento trovato per questo account.","No subscription found for this account."):
      status==="error"?t("Verifica non riuscita. Riprova con Ripristina acquisti.","Could not verify. Please retry with Restore purchases."):""}</div>
  </div>;
}
