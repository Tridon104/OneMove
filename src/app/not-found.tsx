import { Brand } from "@/components/brand";
import {GameLink} from "./game-link";
import { Pico } from "@/components/art/pico";
export default function NotFound(){
  return <main className="loading-shell"><div style={{width:130}}><Pico mood="think"/></div>
    <h1 className="loading-brand"><Brand/> · 404</h1>
    <p>Pagina non trovata · Page not found</p>
    <GameLink className="action max-w-72" href="/?start=daily">Gioca · Play</GameLink>
  </main>;
}
