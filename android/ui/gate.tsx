// Keep the first age choice independent of the chess engine, puzzle banks and account code.
import {createRoot} from "react-dom/client";
import {useEffect} from "react";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "@/app/globals.css";
import "@/app/home.css";
import "./finish.css";
import {AgeScreen} from "./age";
import {installFeedback} from "./feedback";
import {mobilePort} from "@/lib/mobile-ads";

function Gate(){
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>mobilePort()?.postMessage("ready"));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return <AgeScreen/>;
}
const root=createRoot(document.getElementById("game")!);
installFeedback();
root.render(<Gate/>);
