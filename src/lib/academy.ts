import {course} from "./course";
import type {Progress} from "./progress";

type Pair=[string,string];
export const outcomes:Record<string,Pair>={
  "lab-00cfq":["Riconoscere una torre che può dare matto.","Spot a rook that can deliver mate."],
  "lab-005n7":["Seguire uno scacco anche dopo un blocco.","Follow a check through an interposition."],
  "lab-008p4":["Colpire una torre mentre il re deve muoversi.","Attack a rook while the king must move."],
  "lab-003jb":["Usare la donna per dare scacco e vincere una torre.","Check with the queen and win a rook."],
  "lab-008y3":["Liberare una colonna con una cattura forzante.","Clear a file with a forcing capture."],
  "lab-0068b":["Allontanare la donna dalla difesa di una torre.","Draw the queen away from a rook."],
  "lab-00jr7":["Coordinare donna e alfiere per restringere le fughe.","Coordinate queen and bishop to cut off escapes."],
  "lab-00nhk":["Aprire la colonna h per la donna.","Open the h-file for the queen."],
  "lab-04ndo":["Eliminare il difensore prima di far entrare il cavallo.","Remove the defender before the knight enters."],
  "lab-08gve":["Deviare una torre con un sacrificio di donna.","Deflect a rook with a queen sacrifice."],
  "lab-037d4":["Distinguere due mosse di torre sulla stessa casa.","Choose which rook should reach the same square."],
  "lab-07llu":["Sospingere il re con tre tipi di pezzi.","Drive the king with three kinds of pieces."],
  pawn:["Distinguere avanzata, cattura e controllo delle case.","Separate forward moves, captures and control."],
  knight:["Prevedere dove atterra il cavallo anche con la strada chiusa.","Find a knight’s landing squares through traffic."],
  bishop:["Aprire una diagonale e mantenere la pressione su f7.","Open a diagonal and keep pressure on f7."],
  rook:["Tagliare la strada al re senza avvicinare la torre.","Cut off the king while keeping the rook safe."],
  queen:["Passare dalla diagonale alla colonna per dare scacco.","Switch from a diagonal to a file to give check."],
  king:["Uscire dallo scacco e riconoscere una cattura sicura.","Escape check and recognise a safe capture."],
  "pawn-takes":["Catturare in diagonale e svilupparsi attaccando la donna.","Capture diagonally and develop with tempo on the queen."],
  block:["Parare uno scacco a distanza con un pezzo protetto.","Block a long-range check with a protected piece."],
  hanging:["Contare i difensori prima di prendere un pezzo.","Count defenders before taking a piece."],
  centre:["Controllare d5 con un pedone e un cavallo.","Control d5 with a pawn and a knight."],
  develop:["Sviluppare due pezzi creando minacce concrete.","Develop two pieces with concrete threats."],
  castle:["Verificare il percorso del re prima di arroccare.","Check the king’s route before castling."],
  fianchetto:["Preparare la grande diagonale senza perdere tempi.","Prepare the long diagonal without wasting moves."],
  fork:["Costringere il re a muoversi e prendere la torre.","Force the king away to win a rook."],
  mate:["Riconoscere un re senza case di fuga sull’ultima traversa.","Recognise a king trapped on the back rank."],
  pin:["Capire quando il cavallo non può lasciare il re scoperto.","See why a knight cannot leave its king exposed."],
  skewer:["Usare lo scacco per raggiungere la donna dietro al re.","Use check to reach the queen behind the king."],
  promotion:["Scegliere il pezzo e usarlo subito dopo la promozione.","Choose a promotion and activate the new piece."],
  ep:["Riconoscere l’unico turno in cui puoi catturare en passant.","Spot the single turn when en passant is legal."],
  italian:["Scegliere tra la spinta centrale e il piano lento con c3 e d3.","Compare an immediate central break with the quiet c3 and d3 plan."],
  spanish:["Mettere pressione su e5 attaccando il suo difensore.","Put pressure on e5 by attacking its defender."],
  scotch:["Aprire il centro prima di sviluppare l’alfiere.","Open the centre before developing the bishop."],
  sicilian:["Controllare d4 dal lato e attaccare e4 con tempo.","Control d4 from the flank and attack e4 with tempo."],
  gambit:["Recuperare il pedone offerto sviluppando l’alfiere.","Regain the offered pawn while developing the bishop."],
  caro:["Far uscire l’alfiere prima di chiudere la catena.","Develop the bishop before closing the pawn chain."],
  french:["Attaccare la base della catena con pedone e cavallo.","Attack the base of a pawn chain with pawn and knight."],
  opposition:["Costringere il re a cedere il passaggio.","Force the opposing king to give way."],
  square:["Calcolare se il re raggiunge un pedone passato.","Calculate whether the king can catch a passer."],
  ladder:["Alternare le torri per togliere una traversa alla volta.","Alternate rooks to take away one rank at a time."],
  evans:["Scambiare un pedone per tempi di sviluppo e centro.","Trade a pawn for time and a strong centre."],
  "sicilian-open":["Calcolare la ripresa in d4 e la difesa di e4.","Calculate the d4 recapture and the defence of e4."],
  qgd:["Creare la struttura di Carlsbad con il cambio in d5.","Reach the Carlsbad structure by exchanging on d5."],
  discovery:["Liberare una linea di scacco creando una seconda minaccia.","Uncover a check while creating another threat."],
  remove:["Eliminare il difensore di h7 senza perdere il sostegno all’attacco.","Remove the h7 defender while preserving the attack."],
  "back-deflect":["Deviare la torre che protegge l’ultima traversa.","Deflect the rook guarding the back rank."],
  breakthrough:["Calcolare due sacrifici per liberare un pedone laterale.","Calculate two sacrifices to free a flank pawn."],
  "rook-behind":["Sostenere la corsa del passato da dietro.","Support a passed pawn from behind."],
  minority:["Creare un bersaglio in c6 e attaccarlo sulla colonna c.","Create a target on c6 and attack it down the c-file."],
  isolani:["Trasformare il pedone isolato in attività per i pezzi.","Turn an isolated pawn into piece activity."],
  opera:["Coordinare torri e alfieri sulla colonna aperta.","Coordinate rooks and bishops on the open file."],
  smother:["Costringere la torre a togliere al proprio re l’ultima fuga.","Force a rook to block its own king’s last escape."],
  lucena:["Costruire un ponte per riparare il re dagli scacchi.","Build a bridge to shield the king from checks."],
  philidor:["Scegliere quando passare dalla difesa laterale agli scacchi da dietro.","Time the switch from a barrier to rear checks."],
  "reti-chase":["Guadagnare un tempo minacciando due obiettivi.","Gain a tempo by pursuing two goals."],
  "reti-race":["Decidere quando interrompere l’inseguimento e promuovere.","Decide when to stop chasing and race to promote."],
  evergreen:["Calcolare un sacrificio di donna fino allo scacco doppio.","Calculate a queen sacrifice leading to double check."],
  lasker:["Aprire due colonne e portare la torre all’attacco.","Tear open two files and bring a rook into the attack."],
  thomas:["Costruire una sequenza di scacchi fino alla prima traversa.","Build a chain of checks down to the first rank."],
  "byrne-opening":["Sfruttare un tempo sulla donna per demolire il centro.","Gain time against the queen to undermine the centre."],
  "byrne-windmill":["Alternare scacchi diretti e di scoperta dopo il sacrificio.","Alternate direct and discovered checks after the sacrifice."],
  "byrne-net":["Assegnare una casa di fuga a ciascun pezzo attaccante.","Assign each attacker an escape square to cover."],
  "capa-king":["Valutare quali pedoni cedere per attivare il re.","Decide which pawns to give up to activate the king."],
  "capa-switch":["Creare una seconda debolezza lontano dal passato.","Create a second weakness far from the passed pawn."],
  saavedra:["Calcolare il controgioco di stallo prima di promuovere.","Calculate the stalemate defence before promoting."]
};

export const catalogue=course.flatMap(band=>band.units.flatMap((unit,index)=>
  unit.lessons.map(lesson=>({band,unit,index,lesson}))));
export const studyCount=(line:string)=>Math.ceil(line.split(" ").length/2);

export function plan(progress:Pick<Progress,"lessons"|"lessonReviews">,today:string){
  const done=new Set(progress.lessons);
  const recent=catalogue.find(x=>x.lesson.id===progress.lessons?.at(-1));
  const pending=catalogue.filter(x=>!done.has(x.lesson.id));
  const next=pending.find(x=>x.band===recent?.band)??pending[0];
  const dueAt=(id:string)=>progress.lessonReviews?.[id]?.due??Infinity;
  const due=catalogue.filter(x=>done.has(x.lesson.id)&&dueAt(x.lesson.id)<=Date.parse(today))
    .sort((a,b)=>dueAt(a.lesson.id)-dueAt(b.lesson.id));
  return {next,due,completed:catalogue.length-pending.length};
}
