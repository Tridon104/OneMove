// Flatten recurring, immutable vector artwork once, not during each WebView
// navigation. The same React drawings remain the source of truth for the site.
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {require} from "tsx/cjs/api";
import sharp from "sharp";
import {join} from "node:path";

const {Scenery,Plinth}=require("../../src/components/art/landscape-layers.tsx",import.meta.url);
const {ChessPiece}=require("../../src/components/chess-piece.tsx",import.meta.url);
const {PathDrawing}=require("../../src/components/path-art.tsx",import.meta.url);
const {Medal}=require("../../src/components/art/medal.tsx",import.meta.url);
const {BADGES}=require("../../src/lib/rewards.ts",import.meta.url);
const render=(component,props)=>renderToStaticMarkup(createElement(component,props));
const wrap=(body,w,h)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

export async function makeSprites(out){
  // These are static across Home, Friends, Profile, Collection and sheets.
  // Bake both CSS breakpoints to retain the original mobile composition.
  for(const [name,svg,width,height] of [
    ["valley",render(Scenery,{narrow:true}),1360,680],
    ["hills",render(Scenery,{}),1360,680],
    ["plinth",render(Plinth,{}),680,284]
  ]){
    await sharp(wrap(svg,width,height)).webp({lossless:true}).toFile(join(out,name+".webp"));
  }
  const rules=[];
  async function sheet(name,selector,items,cols,w,h){
    const rows=Math.ceil(items.length/cols);
    const images=items.map(({id,svg},i)=>{
      const x=i%cols,y=Math.floor(i/cols);
      rules.push(`[${selector}="${id}"]{background-position:${100*x/(cols-1)}% ${100*y/(rows-1)}%}`);
      return `<svg x="${x*w}" y="${y*h}" width="${w}" height="${h}">${svg}</svg>`;
    });
    await sharp(wrap(images.join(""),cols*w,rows*h)).webp({lossless:true}).toFile(join(out,name+".webp"));
    rules.push(`[${selector}]{background-image:url(./${name}.webp);background-size:${cols*100}% ${rows*100}%;background-repeat:no-repeat}`);
  }
  const pieces=["w","b"].flatMap(color=>Array.from("pnbrqk",type=>({
    id:color+type,svg:render(ChessPiece,{type,color})
  })));
  await sheet("pieces","data-stone",pieces,4,192,192);
  const paths=Array.from("pnbrqk",(piece,level)=>{
    // Each sky needs a distinct gradient id when combined on the same sheet.
    const scene=render(PathDrawing,{level,id:"path"+level});
    const symbol=render(ChessPiece,{type:piece,color:"w"}).replace("<svg ",
      '<svg x="20.4" y="14.28" width="79.2" height="79.2" ');
    return {id:piece,svg:scene.replace("</svg>",symbol+"</svg>")};
  });
  await sheet("paths","data-course-path",paths,3,300,285);
  const medals=BADGES.map(({id})=>{
    const icons=render(Medal,{id}).match(/<svg\b.*?<\/svg>/gs);
    if(icons?.length!==2)throw Error("Check Medal artwork");
    const symbol=icons[1].replace("<svg ",'<svg x="25.65" y="23.92" width="38.7" height="38.7" ');
    return {id,svg:icons[0].replace("</svg>",symbol+"</svg>")};
  });
  await sheet("medals","data-medal",medals,4,180,208);
  return rules.join("\n");
}
