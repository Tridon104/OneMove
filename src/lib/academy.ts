import {fieldGoals} from "./workshops";
import {course} from "./course";
import type {Progress} from "./progress";

type Pair=[string,string];
export const outcomes:Record<string,Pair>={
  ...fieldGoals,
  "lab-00cfq":["Trova la torre che può dare matto.","Spot a rook that can deliver mate."],
  "lab-005n7":["Dai ancora scacco dopo che l’avversario blocca la torre.","Follow a check through an interposition."],
  "lab-008p4":["Attacca la torre mentre dai scacco al re.","Attack a rook while the king must move."],
  "lab-003jb":["Dai scacco con la donna e conquista la torre.","Check with the queen and win a rook."],
  "lab-008y3":["Cattura con scacco per liberare una colonna.","Clear a file with a forcing capture."],
  "lab-0068b":["Allontana la donna che protegge la torre.","Draw the queen away from a rook."],
  "lab-00jr7":["Usa donna e alfiere per chiudere le vie di fuga del re.","Coordinate queen and bishop to cut off escapes."],
  "lab-00nhk":["Libera la colonna h per far entrare la donna.","Open the h-file for the queen."],
  "lab-04ndo":["Togli di mezzo il difensore prima di far entrare il cavallo.","Remove the defender before the knight enters."],
  "lab-08gve":["Attira la torre lontano dalla sua ultima traversa.","Deflect a rook with a queen sacrifice."],
  "lab-037d4":["Scegli quale delle due torri deve muoversi.","Choose which rook should reach the same square."],
  "lab-07llu":["Spingi il re dalla terza alla quinta traversa.","Drive the king with three kinds of pieces."],
  pawn:["Scopri come avanza il pedone e dove può catturare.","Learn how a pawn moves and where it captures."],
  knight:["Impara il salto a L e scavalca gli altri pezzi.","Jump over pieces with the knight’s L-shaped move."],
  bishop:["Apri la strada all’alfiere e attacca f7.","Open a diagonal and keep pressure on f7."],
  rook:["Taglia la strada al re tenendo la torre a distanza.","Cut off the king while keeping the rook safe."],
  queen:["Muovi la donna in diagonale e poi in verticale per dare scacco.","Switch from a diagonal to a file to give check."],
  king:["Scopri quando il re può catturare chi gli dà scacco.","Escape check and recognise a safe capture."],
  "pawn-takes":["Cattura in diagonale, poi porta in gioco un pezzo che attacca la donna.","Capture diagonally and develop with tempo on the queen."],
  block:["Blocca lo scacco con un pezzo protetto.","Block a long-range check with a protected piece."],
  hanging:["Prima di catturare, conta chi difende il pezzo.","Count defenders before taking a piece."],
  centre:["Controlla la casa d5 con un pedone e un cavallo.","Control d5 with a pawn and a knight."],
  develop:["Porta in gioco due pezzi e crea una minaccia con ciascuno.","Develop two pieces with concrete threats."],
  castle:["Controlla se il re può arroccare in sicurezza.","Check the king’s route before castling."],
  fianchetto:["Prepara la diagonale lunga per il tuo alfiere.","Prepare the long diagonal without wasting moves."],
  fork:["Costringi il re a spostarsi, poi cattura la torre.","Force the king away to win a rook."],
  mate:["Trova il matto contro un re bloccato dai suoi pedoni.","Recognise a king trapped on the back rank."],
  pin:["Scopri perché il cavallo non può muoversi senza esporre il re.","See why a knight cannot leave its king exposed."],
  skewer:["Dai scacco e cattura la donna nascosta dietro al re.","Use check to reach the queen behind the king."],
  promotion:["Scegli in quale pezzo trasformare il pedone e usalo subito.","Choose a promotion and activate the new piece."],
  ep:["Scopri quando puoi catturare un pedone di passaggio.","Spot the single turn when en passant is legal."],
  italian:["Prepara il centro con c3 e d3 e metti al sicuro il re.","Prepare the centre with c3 and d3 and castle safely."],
  spanish:["Attacca il pezzo che difende il pedone in e5.","Put pressure on e5 by attacking its defender."],
  scotch:["Apri il centro prima di muovere l’alfiere.","Open the centre before developing the bishop."],
  sicilian:["Controlla d4 e attacca il pedone in e4.","Control d4 from the flank and attack e4 with tempo."],
  gambit:["Recupera il pedone mentre porti in gioco l’alfiere.","Regain the offered pawn while developing the bishop."],
  caro:["Fai uscire l’alfiere prima di bloccarlo con i pedoni.","Develop the bishop before closing the pawn chain."],
  french:["Attacca la base della catena di pedoni con un pedone e un cavallo.","Attack the base of a pawn chain with pawn and knight."],
  opposition:["Costringi il re avversario a lasciarti passare.","Force the opposing king to give way."],
  square:["Calcola se il re può raggiungere il pedone prima che promuova.","Calculate whether the king can catch a passer."],
  ladder:["Alterna le torri per togliere al re una traversa alla volta.","Alternate rooks to take away one rank at a time."],
  evans:["Offri un pedone per occupare il centro più in fretta.","Offer a pawn to take the centre faster."],
  "sicilian-open":["Riprendi in d4 e difendi il pedone in e4.","Calculate the d4 recapture and the defence of e4."],
  qgd:["Scambia in d5 per ottenere la struttura di pedoni Carlsbad.","Reach the Carlsbad structure by exchanging on d5."],
  discovery:["Scopri uno scacco e attacca un secondo bersaglio.","Uncover a check while creating another threat."],
  remove:["Elimina chi difende h7 mantenendo vivo l’attacco.","Remove the h7 defender while preserving the attack."],
  "back-deflect":["Allontana la torre che difende l’ultima traversa.","Deflect the rook guarding the back rank."],
  breakthrough:["Sacrifica due pedoni per aprire la strada a un terzo.","Calculate two sacrifices to free a flank pawn."],
  "rook-behind":["Metti la torre dietro il pedone per aiutarlo a promuovere.","Support a passed pawn from behind."],
  minority:["Crea un punto debole in c6 e attaccalo lungo la colonna.","Create a target on c6 and attack it down the c-file."],
  isolani:["Usa il pedone isolato per liberare i tuoi pezzi.","Turn an isolated pawn into piece activity."],
  opera:["Combina torri e alfieri per attaccare sulla colonna aperta.","Coordinate rooks and bishops on the open file."],
  smother:["Costringi la torre a bloccare l’ultima fuga del suo re.","Force a rook to block its own king’s last escape."],
  lucena:["Usa la torre come scudo per proteggere il re dagli scacchi.","Build a bridge to shield the king from checks."],
  philidor:["Scegli quando iniziare a dare scacco da dietro.","Time the switch from a barrier to rear checks."],
  "reti-chase":["Crea due minacce in una mossa per guadagnare tempo.","Gain a tempo by pursuing two goals."],
  "reti-race":["Decidi quando smettere di inseguire il pedone e spingere il tuo.","Decide when to stop chasing and race to promote."],
  evergreen:["Calcola come arrivare allo scacco doppio sacrificando la donna.","Calculate a queen sacrifice leading to double check."],
  lasker:["Apri due colonne e porta la torre all’attacco.","Tear open two files and bring a rook into the attack."],
  thomas:["Spingi il re fino alla prima traversa con una serie di scacchi.","Build a chain of checks down to the first rank."],
  "byrne-opening":["Attacca la donna per guadagnare tempo e indebolire il centro.","Gain time against the queen to undermine the centre."],
  "byrne-windmill":["Dopo il sacrificio alterna scacchi diretti e di scoperta.","Alternate direct and discovered checks after the sacrifice."],
  "byrne-net":["Usa ogni pezzo per togliere al re una via di fuga.","Assign each attacker an escape square to cover."],
  "capa-king":["Scegli quali pedoni cedere per portare il re in gioco.","Decide which pawns to give up to activate the king."],
  "capa-switch":["Crea una seconda debolezza lontano dal pedone passato.","Create a second weakness far from the passed pawn."],
  saavedra:["Evita lo stallo scegliendo il pezzo giusto per la promozione.","Calculate the stalemate defence before promoting."]
};

export const catalogue=course.flatMap(band=>band.units.flatMap((unit,index)=>
  unit.lessons.map(lesson=>({band,unit,index,lesson}))));
export const studyCount=(line:string)=>Math.ceil(line.split(" ").length/2);

export function plan(progress:Pick<Progress,"lessons"|"lessonReviews"|"dailyTrack">,today:string){
  const done=new Set(progress.lessons);
  const recent=catalogue.find(x=>x.lesson.id===progress.lessons?.at(-1));
  const pending=catalogue.filter(x=>!done.has(x.lesson.id));
  const preferred=recent?.band??course[[0,2,3,4,5][(progress.dailyTrack??4)-4]];
  const next=pending.find(x=>x.band===preferred)??pending[0];
  const dueAt=(id:string)=>progress.lessonReviews?.[id]?.due??Infinity;
  const due=catalogue.filter(x=>done.has(x.lesson.id)&&dueAt(x.lesson.id)<=Date.parse(today))
    .sort((a,b)=>dueAt(a.lesson.id)-dueAt(b.lesson.id));
  return {next,due,completed:catalogue.length-pending.length};
}
