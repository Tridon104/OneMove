import type {ReactNode} from "react";
// Consent links open inside the game, including when offline.
export default function PrivacyLink({children}:{children:ReactNode}){
  return <button type="button" className="privacy-inline" onClick={()=>{
    window.dispatchEvent(new Event("game-privacy"));
  }}>{children}</button>;
}
