import {dailyPuzzles} from "./schedule";
import {isSeason,isTrack,yearCourse} from "./daily-level";

export function reminderCopy(it:boolean,date:string,track:unknown,saved:unknown,played:number,followup:boolean){
  const course=isSeason(saved)||isTrack(saved)||saved===1||saved===2||saved===3?saved:
    isTrack(track)?yearCourse(track):3;
  const mate=dailyPuzzles(date,course).slice(played).some(p=>p.tactic?.motif==="mateIn2");
  if(mate)return {
    title:it?"Scacco matto in 2. Riesci a trovarlo?":"Mate in two. Can you spot it?",
    intro:it?"Nella sfida di oggi puoi dare matto in due mosse. Qual è la prima? Pico ti aspetta sulla scacchiera.":"One of today’s positions has a mate in two. What’s the first move? Join Pico at the board."
  };
  if(played>0)return {
    title:it?"Riprendiamo dalla tua ultima mossa?":"Pick up where you left off?",
    intro:it?"Pico ha tenuto il tuo posto. Completa la sfida di oggi e scopri come hai giocato.":"Pico saved your spot. Finish today’s five and see how you did."
  };
  return {
    title:followup?(it?"Continua la serie di ieri":"Keep yesterday’s streak going"):(it?"La sfida di oggi ti aspetta":"Today’s five puzzles are ready"),
    intro:it?"Cinque posizioni, due minuti. Quante ne risolvi al primo tentativo?":"Five positions, two minutes. How many can you solve on your first try?"
  };
}
