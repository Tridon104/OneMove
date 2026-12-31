import {bands} from "./year-bank";
import {tacticPuzzle,type Motif} from "./tactics";
import {tracks,type Track} from "./daily-level";
import type {Puzzle} from "./puzzles";

// The 4-character sample reply holds four squares, plus an optional ~promotion.
// Split only the requested band. No chess engine or network access on startup.
const alphabet="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";
const squares=Array.from(alphabet,(_,i)=>"abcdefgh"[i%8]+(1+(i>>3)));
const cache:string[][]=[];
const band=(index:number)=>cache[index]??=bands[index].split("\n");
function unpack(data:string){
  let reply="";
  for(let i=0;i<data.length;){
    if(reply)reply+=" ";
    for(let n=0;n<4;n++)reply+=squares[alphabet.indexOf(data[i++])];
    if(data[i]==="~"){reply+=data[i+1];i+=2;}
  }
  return reply;
}
function decode(row:string):Puzzle{
  const [id,rating,motif,fen,last,line,replies]=row.split("|");
  return tacticPuzzle([id,fen,+rating,motif as Motif,last,line,unpack(replies)]);
}
export function annualFive(date:string,track:Track):Puzzle[]{
  const rows=band(track-4);
  const day=Date.parse(date)/86400000;
  const offset=((day*5)%rows.length+rows.length)%rows.length;
  return rows.slice(offset,offset+5).map(row=>({...decode(row),track,annual:true}));
}

const lookup=new Map<string,string>();
export function annualById(id:string){
  if(!id.startsWith("lichess-"))return;
  if(!lookup.size)for(const track of tracks)for(const row of band(track-4))lookup.set(row.slice(0,5),row);
  const found=lookup.get(id.slice(8));
  return found?decode(found):undefined;
}

// Visit nearby rating bands only if the requested motif is rare at this level.
export function practiceSet(track:Track,side:"w"|"b"|"any",exclude:Set<string>,limit:number,seed:number,theme?:Motif){
  const result:Puzzle[]=[];
  for(const current of [...tracks].sort((a,b)=>Math.abs(a-track)-Math.abs(b-track))){
    const rows=band(current-4);
    for(let k=0;k<rows.length;k++){
      const row=rows[(seed+k)%rows.length];
      if(theme&&!row.includes("|"+theme+"|"))continue;
      if(exclude.has("lichess-"+row.slice(0,5)))continue;
      if(side!=="any"&&row[row.indexOf(" ")+1]!==side)continue;
      result.push(decode(row));
      if(result.length===limit)return result;
    }
  }
  return result;
}
