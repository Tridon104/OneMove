import Link from "next/link";
import { Pico } from "@/components/art/pico";
export default function NotFound(){
  return <main className="loading-shell"><div style={{width:130}}><Pico mood="think"/></div>
    <h1 className="loading-brand">Chess<span>Five</span> · 404</h1>
    <p>Pagina non trovata · Page not found</p>
    <Link className="action" style={{maxWidth:300}} href="/?start=daily">Gioca · Play</Link>
  </main>;
}
