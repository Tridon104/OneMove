// Run from the repository root. The WebView and launcher share the actual
// face, crown and rook mark. The Android app only decodes the final WebP.
import {createRequire} from "node:module";
import {readFile,mkdir} from "node:fs/promises";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {transform} from "esbuild";
import {require} from "tsx/cjs/api";
import sharp from "sharp";

const output="android/app/src/main/res/drawable-nodpi/";
const svg=(box,width,height,content)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
  viewBox="${box}" width="${width}" height="${height}">${content}</svg>`);
const read=async name=>(await readFile("android/art/"+name+".svg","utf8")).replace(/<svg[^>]*>|<\/svg>/g,"");
const words=await read("wordmark"), valley=await read("valley"), men=await read("strategy");
const render=(component,props)=>renderToStaticMarkup(createElement(component,props));
const {Icon}=require("../../src/components/art/icon.tsx",import.meta.url);
const rook=render(Icon,{name:"rook"}).replace(/<svg[^>]*>|<\/svg>/g,"");
const source=(await readFile("src/components/art/pico.tsx","utf8"))
  .replace(/import styles .*?;/,'const styles={head:"head",blink:"eyes"};');
const compiled=await transform(source,{loader:"tsx",jsx:"automatic",format:"cjs"});
const module={exports:{}};
new Function("module","require",compiled.code)(module,createRequire(import.meta.url));
const face=render(module.exports.Pico,{mood:"idle"}).match(/<g class="head">([\s\S]+?)<path fill="#cd3845"/)?.[1];
if(!face?.includes('class="eyes"'))throw Error("Check Pico head and eyes in the splash artwork");
const head=face.replace('class="eyes"','transform="translate(-5 5)"');

// The tilted green rook and the lettering are grouped so the width and
// spacing match in the system icon, portrait frame and wide composition.
function mark(x,y,size){
  const outline='<path d="M7 5H19V12H26V5H38V12H45V5H57V23L50 30L53 49Q60 50 60 59H4Q4 50 11 49L14 30L7 23Z" stroke-width="15"/>';
  return `<g transform="translate(${x} ${y}) scale(${size/64}) rotate(-8 32 32)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(0 6)" opacity=".18" stroke="#226793">${outline}</g>
    <g stroke="#fffef6" fill="#fffef6">${outline}</g>${rook}</g>`;
}
function logo(x,y,width){
  const pair=(colour,second=colour)=>`<use xlink:href="#chess" fill="${colour}"/><use xlink:href="#five" fill="${second}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${width/537}) translate(-269 -42)" stroke-linejoin="round">
    <g transform="translate(99 0)">
      <g transform="translate(0 8)" opacity=".18" stroke="#226793" stroke-width="16">${pair("#226793")}</g>
      <g stroke="#fffef6" stroke-width="15">${pair("#fffef6")}</g>
      <g transform="translate(0 3)">${pair("#112641","#006952")}</g>
      ${pair("#1c3857","#00a784")}
    </g>
    ${mark(3,5,77)}
  </g>`;
}
function star(x,y,r,colour="#fff9cd"){
  return `<path transform="translate(${x} ${y}) scale(${r/16})" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16" fill="${colour}" stroke="#fffdf3" stroke-width="1.7"/>`;
}
const player=`
  <path d="M302 461Q369 462 413 436Q437 425 463 434L442 450L461 476Q427 465 402 475Q358 493 302 461" fill="#d63448"/>
  <path d="M322 451C388 469 395 380 465 389L448 409L459 430C417 417 389 496 322 451" fill="#ff5555"/>
  <path d="M379 442C408 429 419 392 459 391L450 401C418 400 406 435 379 442" fill="#ff8b79"/>
  <path d="M168 432C136 486 158 568 208 573H346C387 556 405 469 353 411Z" fill="#172c49"/>
  <path d="M190 534Q164 464 269 464Q363 465 351 537Z" fill="#f3faff"/>
  <path d="M174 439Q247 500 377 441L373 464Q280 519 174 469Z" fill="#0b1835" opacity=".22"/>
  <g transform="translate(108 232) rotate(4 158 193) scale(1.37)"><g>${head}
  <path fill="#cd3845" d="M45 142Q111 167 190 137Q207 142 191 165Q121 190 48 164Q36 148 45 142"/>
  <path fill="#ff5655" d="M44 140Q105 164 186 136Q202 135 194 151Q111 185 43 154Q36 146 44 140"/>
  <path d="M57 147Q81 155 94 154" stroke="#ff9892" stroke-width="5" stroke-linecap="round" fill="none"/>
  <circle cx="158" cy="164" r="15" fill="#d98620"/>
  <circle cx="158" cy="161" r="14" fill="#ffce39" stroke="#ffe985" stroke-width="3"/>
  <path fill="#fff8d5" d="M158 151L161 157L168 158L163 163L164 170L158 166L152 170L153 163L148 158L155 157Z"/>
  </g>
`;
const hands=`
  <ellipse cx="387" cy="526" rx="50" ry="12" fill="url(#shadow)" opacity=".52"/>
  <path d="M359 447C408 452 453 530 406 530Q363 530 346 479Z" fill="url(#flipper)"/>
  <path d="M385 466Q410 480 415 507Q406 487 385 476Z" fill="#527194"/>
  <ellipse cx="165" cy="531" rx="62" ry="13" fill="url(#shadow)" opacity=".4"/>
  <path d="M165 434C129 432 106 480 143 500Q175 521 230 492C248 482 233 454 203 451Q184 440 165 434" fill="url(#flipper)"/>
  <path d="M128 470Q133 447 162 441Q194 446 215 466Q187 452 160 452Q137 452 128 470" fill="#45678d"/>
`;
// Perspective grid, with Pico playing White from the far side. The knight
// lands two files and one rank from both the rook and the king.
function point(i,j){
  const t=1/(1-j/12);
  return [262+(i-4)*58*t,518+34*j*t];
}
const board=[];
for(let j=0;j<8;j++){
  for(let i=0;i<8;i++){
    const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>point(i,j).join(",")).join(" ");
    const fill=(i+j)%2?"#319f96":"#fff1c8";
    board.push(`<polygon points="${corners}" fill="${fill}" stroke="${fill}" stroke-width="1.4"/>`);
  }
}
function piece(id,i,j,size,dy=0,angle=0){
  const [x,y]=point(i+.5,j+.5);
  return `<g transform="translate(${x} ${y+dy}) scale(${size}) rotate(${angle})">
    <ellipse cx="19" cy="0" rx="62" ry="13" fill="#0e455b" opacity=".2"/>
    <use xlink:href="#${id}"/>
  </g>`;
}
const game=`<path d="M-5 507H529L1066 1390H-542Z" fill="#fee5a1"/>
  <path d="M-5 507H529L553 542H-29Z" fill="#fffde7"/>
  ${board.join("")}
  <path fill="url(#boardLight)" d="M-5 518H529L1066 1390H-542Z"/>
  <ellipse cx="255" cy="522" rx="176" ry="39" fill="url(#shadow)" opacity=".47"/>
  ${hands}
  ${piece("whitePawn",1,1,.5)}
  ${piece("whitePawn",4,1,.51)}
  <path d="M${point(3,2)}L${point(4,2)}L${point(4,3)}L${point(3,3)}Z" fill="#ffc535" stroke="#fff295" stroke-width="3"/>
  <ellipse cx="225" cy="620" rx="110" ry="49" fill="url(#shine)"/>
  ${piece("ivoryKnight",3,2,1.04,-14,-5)}
  ${star(154,549,11,"#ffcf39")}${star(290,603,8,"#ffcf39")}
  ${piece("blackRook",1,3,.94)}${piece("blackKing",5,3,.94)}
  <path fill="url(#shade)" d="M-825 631H833V1370H-825Z"/>`;
const defs=`<defs>${words}
  <linearGradient id="boardLight" gradientUnits="userSpaceOnUse" x1="20" y1="518" x2="165" y2="755">
    <stop stop-color="#fffdd5" stop-opacity=".28"/><stop offset=".52" stop-color="#ffefd7" stop-opacity="0"/>
    <stop offset="1" stop-color="#025c6f" stop-opacity=".24"/>
  </linearGradient>
  <linearGradient id="shade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="648" y2="985">
    <stop stop-color="#084259" stop-opacity="0"/><stop offset=".33" stop-color="#0d3650" stop-opacity=".76"/>
    <stop offset=".72" stop-color="#102c49" stop-opacity=".95"/><stop offset="1" stop-color="#102c49"/>
  </linearGradient>
</defs>`;
const scene='<rect x="-830" y="-200" width="1660" height="1540" fill="#115363"/>'+valley+men+defs+player+game+star(146,324,13,"#ffce46")+star(128,344,6)+star(387,320,8);

// Match the sculpted figures on Pico's board. The two rows have identical
// silhouettes so a lit plinth can fade in without moving the piece.
const sculpts = men + await read("rank");
const rookFigure=sculpts.match(/<g id="blackRook">[\s\S]*?<\/g>/)[0]
  .replace("blackRook","lightRook").replace("blackBase","whiteBase")
  .replaceAll("#ebony","#ivory").replace("#152744","#e2a04b")
  .replace("#172947","#d17d2a").replace("#6588af","#ffcf57").replace("#aac4dc","#fff");
const defsRank=sculpts+'<defs>'+rookFigure+'</defs>';
const models=[["whitePawn",.88],["ivoryKnight",1.07],["bishop",.93],["lightRook",1.1],["queen",.98]];
function row(active){
  const figs=models.map(([name,scale],i)=>{
    const glint=active && (i===1 || i===4) ? star(61,-101,19,"#ffd05a") : "";
    return `<g transform="translate(${110+i*220} 164)">
      <use xlink:href="#plinth"/>
      <use xlink:href="#${name}" transform="translate(0 -3) scale(${scale})"/>
      ${glint}
    </g>`;
  }).join("");
  return svg("0 0 1100 220",1200,240,defsRank+figs);
}
// The shadowed figures are carved from the same shapes as the lit ones.
const active=await sharp(row(true)).png().toBuffer();
const mask=await sharp(row(false)).ensureAlpha().raw().toBuffer();
for(let i=0;i<mask.length;i+=4){
  const light=(mask[i]*.32+mask[i+1]*.6+mask[i+2]*.08)/255;
  const glow=light**3;
  mask[i]=10+90*glow;
  mask[i+1]=29+116*glow;
  mask[i+2]=56+131*glow;
}
const pending=await sharp(mask,{raw:{width:1200,height:240,channels:4}}).png().toBuffer();
const backdrop=`<defs><radialGradient id="depth">
  <stop stop-color="#102c49" stop-opacity=".85"/><stop offset="1" stop-color="#102c49" stop-opacity="0"/>
</radialGradient></defs><ellipse cx="-283" cy="626" rx="283" ry="152" fill="url(#depth)"/>`;
const sprites=await sharp({create:{width:1200,height:480,channels:4,background:"#00000000"}})
  .composite([{input:pending,top:0,left:0},{input:active,top:240,left:0}]).png().toBuffer();

await mkdir(output,{recursive:true});
for(const [file,art] of [
  ["chess_rank",sprites],
  ["chess_launch",svg("-240 -160 960 1280",1536,2048,scene+logo(240,143,396))],
  ["chess_wide",svg("-720 0 1440 960",2160,1440,scene+backdrop+logo(-283,278,376))],
  ["chess_emblem",svg("0 0 432 432",648,648,mark(84,84,264))]
]){
  await sharp(art).webp({quality:95,alphaQuality:100}).toFile(output+file+".webp");
}
