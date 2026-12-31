// Android-only replacements. The source drawings are rendered once by sprites.mjs.
// Preserve the original viewBoxes and classes so positioning and accessibility stay identical.
export function flatArt(context,readFile){
  const tsx=contents=>({contents,loader:"tsx"});
  const icon=(name,size="64 64",extra="")=>'<svg aria-hidden="true" viewBox="0 0 '+size+'" '+extra+' data-flat="'+name+'"/>';
  context.onLoad({filter:/[/]art[/]icon\.tsx$/},()=>tsx(
    'export function Icon({name}){return <svg viewBox="0 0 64 64" aria-hidden="true" className={"art-icon art-"+name} data-symbol={name}/>;}'));
  context.onLoad({filter:/[/]ui[/]controls\.tsx$/},()=>tsx(
    ["QuestArt","ProfileArt","FriendsArt"].map(name=>'export function '+name+'(){return <svg viewBox="0 0 64 64" aria-hidden="true" data-symbol="'+name+'"/>}').join("\n")));
  context.onLoad({filter:/[/]art[/]cup\.tsx$/},()=>tsx(
    'export function CupArt(){return '+icon("prize","220 165",'className="cup-art"')+'}'));
  context.onLoad({filter:/[/]art[/]pico\.tsx$/},()=>tsx(
    'export function Pico({mood="wave"}){return <svg viewBox="0 0 250 255" aria-hidden="true" data-pico="" data-pose={mood}/>;}'));
  context.onLoad({filter:/[/]art[/]modes\.tsx$/},async({path})=>{
    const source=await readFile(path,"utf8");
    if(!source.includes("const colours"))throw Error("Check modes palette");
    return tsx('import { ChessPiece } from "../chess-piece";export function BookArt(){return '+icon("book","144 126")+'}export function RushArt(){return '+icon("rush","144 126")+'}'+source.slice(source.indexOf("const colours")));
  });
  context.onLoad({filter:/[/]art[/]chest\.tsx$/},async({path})=>tsx(
    (await readFile(path,"utf8")).replace("  return (",'  if(!open)return '+icon("chest","116 100",'className="chest"')+';return (')));
}
