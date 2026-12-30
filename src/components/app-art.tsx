import {createContext,useContext,type ReactNode} from "react";

export type AppScene={kind:string; title?:string; detail?:string; light?:string; dark?:string};
export const GameArt=createContext<((scene:AppScene)=>ReactNode)|null>(null);
export function AppArt(props:AppScene){
  const renderArt=useContext(GameArt);
  return renderArt?.(props)??null;
}
