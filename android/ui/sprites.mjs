import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {transform} from "esbuild";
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
  await sharp(join(out,"medals.webp")).grayscale().webp({lossless:true}).toFile(join(out,"locked.webp"));
  rules.push('body .badge-item:not(.earned) [data-medal]{background-image:url(./locked.webp);filter:none}');
  const {Icon}=require("../../src/components/art/icon.tsx",import.meta.url);
  const controls=require("./controls.tsx",import.meta.url);
  const {CupArt}=require("../../src/components/art/cup.tsx",import.meta.url);
  const {Chest}=require("../../src/components/art/chest.tsx",import.meta.url);
  const {BookArt,RushArt}=require("../../src/components/art/modes.tsx",import.meta.url);
  const symbols=["house","trophy","bag","flame","gem","bolt","target","star","crown","rook"]
    .map(id=>({id,svg:render(Icon,{name:id})}));
  for(const name of ["QuestArt","ProfileArt","FriendsArt"])symbols.push({id:name,svg:render(controls[name],{})});
  await sheet("symbols","data-symbol",symbols,4,126,126);
  for(const [name,component,w,h] of [["rush",RushArt,360,315],["book",BookArt,360,315],["prize",CupArt,440,330],["chest",Chest,290,250]]){
    await sharp(wrap(render(component,{}),w,h)).webp({lossless:true}).toFile(join(out,name+".webp"));
    rules.push('svg[data-flat="'+name+'"]{background:url(./'+name+'.webp) center/contain no-repeat}');
  }
  // Emit the same poses in each scarf colour. No live SVG filters on the scroll path.
  const source=(await readFile("src/components/art/pico.tsx","utf8")).replace(/import styles .*?;/,
    'const styles={head:"head"};');
  const compiled=await transform(source,{loader:"tsx",jsx:"automatic",format:"cjs"});
  const module={exports:{}};
  new Function("module","require",compiled.code)(module,createRequire(import.meta.url));
  const palettes={
    red:["cd3845","ff5655","df4146","ff6262","ff9892"],mint:["00867d","12c9a0","059d87","38dcb6","92f7d8"],
    violet:["533496","935be3","7044bc","ab74ef","d3b0ff"],polar:["3987bf","95e5ff","5eaddc","b5f2ff","f1feff"],
    solar:["c16a00","ffbd11","e78400","ffcd37","fff5a0"],ocean:["123885","2282ea","165bc4","3499ff","95cfff"]
  };
  const poses=["wave","cheer","think","idle"];
  for(const [scarf,palette] of Object.entries(palettes)){
    const drawing=poses.map((mood,i)=>{
      let svg=render(module.exports.Pico,{mood});
      if(mood==="think")svg=svg.replace('class="head"','transform="rotate(-7 120 155)"');
      palettes.red.forEach((value,k)=>svg=svg.replaceAll("#"+value,"#"+palette[k]));
      return '<svg x="'+(i%2*350)+'" y="'+(Math.floor(i/2)*357)+'" width="350" height="357">'+svg+'</svg>';
    }).join("");
    await sharp(wrap(drawing,700,714)).webp({lossless:true}).toFile(join(out,"pico-"+scarf+".webp"));
    rules.push((scarf==="red"?"":'[data-scarf="'+scarf+'"] ')+'svg[data-pose]{background-image:url(./pico-'+scarf+'.webp)}');
  }
  rules.push('svg[data-pose]{width:100%;display:block;background-size:200% 200%;background-repeat:no-repeat}');
  poses.forEach((m,i)=>rules.push('svg[data-pose="'+m+'"]{background-position:'+(i%2*100)+'% '+(Math.floor(i/2)*100)+'%}'));
  return rules.join("\n");
}
