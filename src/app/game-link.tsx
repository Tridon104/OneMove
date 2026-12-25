import type {ReactNode} from "react";

// The game reads the initial query and resume record before rendering.
// Use full navigation so the App Router cannot reuse a previous board.
export function GameLink({href,children,className}:{href:string;children:ReactNode;className?:string}){
  return <a className={className} href={href}>{children}</a>;
}
