"use client";

import {destinations} from "@/lib/destinations";
import {GameArt} from "./app-art";
import {pieceSound} from "@/lib/sound";
import {useTrial} from "./video-rewards";
import { memo, useContext, useMemo, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type KeyboardEvent } from "react";
import { Chess, type Square, type Color } from "chess.js";
import { ChessPiece } from "@/components/chess-piece";
import { themeById, type ThemeId } from "@/lib/rewards";
import { pieceLabel } from "@/lib/coach";
import { labels, type Language } from "@/lib/language";
import styles from "./board.module.css";

const files = "abcdefgh";
type Move = { from: string; to: string };
type Drag = {
  id: number;
  startX: number;
  startY: number;
  from: Square;
  board: HTMLElement;
  button: HTMLButtonElement;
  frame?: number;
  track: (event:PointerEvent)=>void;
  centerX:number;
  centerY:number;
  x: number;
  y: number;
  scale: number;
  piece: HTMLElement;
  left: number;
  top: number;
  size: number;
  lift: number;
  dragging: boolean;
  over?: HTMLElement;
};

type ChessBoardProps = {
  positionId?: number;
  language?: Language;
  fen: string;
  orientation: Color;
  movableColor?: Color;
  themeId: ThemeId;
  selected: string | null;
  lastMove: Move | null;
  hint?: Partial<Move> | null;
  lessonArrows?: Move[];
  references?: string[];
  focusedReference?: string | null;
  failedMove?: Move;
  flash?: boolean;
  locked?: boolean;
  onSquare: (square: string | null, from?: string) => void;
};

function point(square: string, side: Color) {
  const x = files.indexOf(square[0]), y = 8 - Number(square[1]);
  return side === "w" ? [x, y] : [7 - x, 7 - y];
}

function Guide({ from, to, side, kind }: Move & { side: Color; kind?:"move"|"effect" }) {
  const [x, y] = point(from, side);
  const [u, v] = point(to, side);
  const length = Math.hypot(u - x, v - y) * 100;
  const angle = Math.atan2(v - y, u - x) * 180 / Math.PI;
  return (
    <svg className={styles.guide} data-arrow={kind} viewBox="0 0 800 800" aria-hidden="true">
      <g transform={`translate(${x * 100 + 50} ${y * 100 + 50}) rotate(${angle})`}>
        <path d={`M30 -8 H${length - 50} V-20 L${length - 14} 0 l-36 20 V8 H30Z`}
          fill={kind==="effect"?"#49dfff":"#ffca37"} stroke={kind==="effect"?"#133b74":"#714617"} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

// A change of selection should only redraw the source and its destinations.
// All input is delegated to the board, keeping the cell props independent of callbacks.
const Cell = memo(function Cell({index,square, className, label, active, legal, reference, locked, stop,
  type, color, travel, motion, motionKey, style, sprites}:{
  sprites:boolean; index:number; square: Square; className:string; label:string; active:boolean; legal?:boolean;
  reference?:string; locked?:boolean; stop:boolean; type?:import("chess.js").PieceSymbol;
  color?:Color; travel?:string; motion:string; motionKey?:string; style?:CSSProperties;
}){
  const piece=type&&color?(sprites?<i data-stone={color+type}/>:<ChessPiece type={type} color={color}/>):null;
  return <button type="button" data-index={index} data-square={square} className={className} disabled={locked}
      tabIndex={!locked&&stop?0:-1} data-legal={legal||undefined} data-reference={reference}
      aria-label={label} aria-pressed={active}>
    {legal&&<span className={piece?styles.capture:styles.dot}/>}
    {piece&&active&&<span className={styles.ghost}>{piece}</span>}
    {piece&&<span key={motionKey} data-man="" data-travel={travel} className={styles.piece+" "+motion} style={style}>{piece}</span>}
  </button>;
});

function boardButton(target:EventTarget) {
  return (target as Element).closest<HTMLButtonElement>("button[data-square]");
}

// Chess.js builds SAN and FENs for verbose moves. Cache only the destinations,
// and only for the lifetime of this exact position.
function positionFor(fen:string) {
  const chess=new Chess(fen);
  const cache=new Map<Square,Set<Square>>();
  function moves(from:Square){
    let squares=cache.get(from);
    if(!squares){
      squares=destinations(chess,from);
      cache.set(from,squares);
    }
    return squares;
  }
  return {chess,moves,check:chess.inCheck()?chess.turn():null};
}

function cellAt(d:Drag) {
  const col=Math.floor((d.x-d.left)/d.size), row=Math.floor((d.y-d.top)/d.size);
  if(col<0||row<0||col>7||row>7)return;
  return d.board.children[row*8+col] as HTMLElement;
}

function moveDrag(d:Drag,event:PointerEvent) {
  if(d.id!==event.pointerId)return;
  d.x=event.clientX;
  d.y=event.clientY;
  if(!d.dragging){
    if(Math.hypot(d.x-d.startX,d.y-d.startY)<(d.lift?5:2))return;
    d.dragging=true;
    d.button.dataset.drag="true";
  }
  // One transform per display frame, with no layout reads or React updates.
  if(d.frame!=null)return;
  d.frame=requestAnimationFrame(()=>{
    d.frame=undefined;
    const over=cellAt(d);
    if(over!==d.over){
      if(d.over)delete d.over.dataset.over;
      if(over&&over!==d.button)over.dataset.over="true";
      d.over=over;
    }
    const x=d.x-d.centerX,y=d.y-d.centerY-d.lift;
    d.piece.style.transform="translate3d("+x+"px,"+y+"px,0) scale("+d.scale+")";
  });
}

function stopTracking(d:Drag){
  d.button.removeEventListener("pointermove",d.track);
  if(d.frame!=null)cancelAnimationFrame(d.frame);
  if(!d.dragging)return;
  delete d.button.dataset.drag;
  if(d.over)delete d.over.dataset.over;
  d.piece.style.removeProperty("transform");
}

export function ChessBoard({
  positionId=0, language = "en", fen, orientation, movableColor=orientation, themeId, selected, lastMove, hint, lessonArrows, references, focusedReference, failedMove, flash, locked, onSquare,
}: ChessBoardProps) {
  const sprites=!!useContext(GameArt);
  // One native disabled state can lock all 64 buttons without changing
  // every memoized cell when an answer lands.
  const Frame=sprites?"fieldset":"div";
  const drag = useRef<Drag | null>(null);
  const ignoreClick = useRef(false);
  const [focus,setFocus]=useState({positionId,index:0});
  const focusIndex=focus.positionId===positionId?focus.index:0;
  const [lastDrop, setDrop] = useState<{positionId:number; x:number; y:number; scale:number; from:Square; to:Square } | null>(null);
  const drop=lastDrop?.positionId===positionId?lastDrop:null;
  // Android reuses the grid between puzzles, even when the board flips.
  // Never carry a pending frame or pointer capture into the new position.
  useLayoutEffect(()=>()=>{
    const d=drag.current;
    drag.current=null;
    ignoreClick.current=false;
    if(d){
      stopTracking(d);
      if(d.button.hasPointerCapture(d.id))d.button.releasePointerCapture(d.id);
    }
  },[positionId]);
  const t = labels(language);
  const {chess,moves,check}=useMemo(()=>positionFor(fen),[fen]);
  const theme = useTrial()??themeById(themeId);
  const targets=selected&&!locked?moves(selected as Square):null;
  const flipped = orientation === "b";
  // A tap changes selection, not the contents or accessible labels of 64 squares.
  const cells=useMemo(()=>Array.from({length:64},(_,i)=>{
    const col=i%8,row=Math.floor(i/8);
    const square=(files[flipped?7-col:col]+(flipped?row+1:8-row)) as Square;
    const piece=chess.get(square);
    const label=piece ? ", "+pieceLabel(piece.type,piece.color,language) : "";
    const base=styles.cell+((col+row)%2?" "+styles.dark:"")+
      (piece?.type==="k"&&piece.color===check?" "+styles.check:"")+
      (piece?.color===movableColor?" "+styles.own:"");
    return {col,row,square,piece,label,base};
  }),[chess,check,flipped,language,movableColor]);
  const [x0, y0] = lastMove ? point(lastMove.from, orientation) : [0, 0];

  // A learner needs time to see the reply, including the rook during castling.
  const castle = lastMove && chess.get(lastMove.to as Square)?.type==="k" &&
    Math.abs(files.indexOf(lastMove.from[0])-files.indexOf(lastMove.to[0]))===2;
  const rookFile = castle && lastMove.to[0]==="g" ? "f" : "d";

  // Empty squares outside the highlighted moves cancel selection, even on a drop.
  function chooseSquare(square: Square, from?: Square) {
    const source = from ?? selected;
    const occupant=chess.get(square);
    if(!source && occupant?.color!==movableColor)pieceSound("tap");
    if(occupant?.color===movableColor && square!==selected)pieceSound("lift");
    if (source && occupant?.color!==movableColor) {
      const legal = source === selected ? targets?.has(square) :
        moves(source as Square).has(square);
      if (!legal)pieceSound("tap");
      if (!legal && !occupant) {
        setDrop(null);
        onSquare(null);
        return;
      }
      if(legal){
        const piece=chess.get(source as Square);
        const capture=occupant || (piece?.type==="p" && source[0]!==square[0]);
        const castles=piece?.type==="k" && Math.abs(files.indexOf(source[0])-files.indexOf(square[0]))===2;
        pieceSound(capture?"capture":castles?"castle":"move");
      }
    }
    onSquare(square, from);
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const button=boardButton(event.target);
    if(!button)return;
    const square=button.dataset.square as Square;
    if (!event.isPrimary || event.button !== 0 || locked || drag.current) return;
    ignoreClick.current = false;
    if (chess.get(square)?.color !== movableColor) return;
    const board = button.parentElement!;
    const rect = board.getBoundingClientRect();
    const left=rect.left+board.clientLeft,top=rect.top+board.clientTop;
    const size = (rect.width - 2 * board.clientLeft) / 8;
    const index=Number(button.dataset.index);
    button.setPointerCapture(event.pointerId);
    const d:Drag = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      from: square, dragging: false, board, size, button,
      x:event.clientX, y:event.clientY, scale:event.pointerType==="touch"?1.2:1.08,
      piece: button.querySelector<HTMLElement>("[data-man]")!,
      left,top,centerX:left+(index%8+.5)*size,centerY:top+(Math.floor(index/8)+.5)*size,
      track:event=>moveDrag(d,event),
      lift: event.pointerType === "touch" ? Math.min(24, size * .4) : 0,
    };
    drag.current=d;
    button.addEventListener("pointermove",d.track,{passive:true});
    // Show legal destinations on press. The following click must not undo the selection.
    if (selected !== square) {
      pieceSound("lift");
      ignoreClick.current = true;
      setDrop(null);
      onSquare(square);
    }
  }

  function offset(d:Drag,square:Square) {
    const [col,row]=point(square,orientation);
    return {x:d.x-d.left-(col+.5)*d.size,y:d.y-d.top-(row+.5)*d.size-d.lift};
  }

  function endDrag(event:ReactPointerEvent<HTMLDivElement>) {
    const d=drag.current;
    if(!d||d.id!==event.pointerId)return;
    drag.current=null;
    stopTracking(d);
    if(!d.dragging)return;
    ignoreClick.current=true;
    // Cancelling leaves the source in place. Its CSS transition settles the piece.
    if(event.type!=="pointerup"||locked)return;
    d.x=event.clientX;
    d.y=event.clientY;
    const to=cellAt(d)?.dataset.square as Square|undefined;
    if(!to||to===d.from||chess.get(to)?.color===movableColor)return;
    setDrop({positionId,...offset(d,to),scale:d.scale,from:d.from,to});
    chooseSquare(to,d.from);
  }

  function navigate(event:KeyboardEvent<HTMLDivElement>) {
    const button=boardButton(event.target);
    if(!button)return;
    const index=Number(button.dataset.index);
    const offsets:Record<string,number>={ArrowRight:1,ArrowLeft:-1,ArrowDown:8,ArrowUp:-8};
    const delta=offsets[event.key];
    if(!delta)return;
    event.preventDefault();
    if((delta===-1&&index%8===0)||(delta===1&&index%8===7))return;
    const next=index+delta;
    if(next<0||next>63)return;
    setFocus({positionId,index:next});
    (event.currentTarget.children[next] as HTMLButtonElement).focus();
  }

  return (
    <Frame className={styles.frame} disabled={sprites?locked:undefined}>
    <div className={styles.rankRail} aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i}>{flipped?i+1:8-i}</span>)}</div>
    <div role="group" aria-label={t(`Scacchiera, giochi con il ${movableColor==="b" ? "Nero" : "Bianco"}. Usa le frecce per spostarti e Invio per selezionare.`, "Board, you play {0}. Use arrows to navigate and Enter to select.", movableColor==="b" ? "Black" : "White")}
      onContextMenu={event=>event.preventDefault()}
      onPointerDown={startDrag} onPointerUp={endDrag}
      onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={navigate}
      onClick={event=>{
        const button=boardButton(event.target);
        if(!button||locked||(ignoreClick.current&&event.detail>0))return;
        setDrop(null);
        chooseSquare(button.dataset.square as Square);
      }}
      className={[styles.board, flash && styles.win].filter(Boolean).join(" ")}
      style={{ "--light": theme.light, "--dark": theme.dark, "--rim": theme.rim } as CSSProperties}>
      {cells.map(({col,row,square,piece,label,base},i) => {
        const active = selected === square;
        const target = targets?.has(square);
        const guided = hint?.from === square || hint?.to === square;
        const referenced = references?.includes(square);
        const rook = castle && square===rookFile+lastMove.to[1];
        const moved = lastMove?.to === square || rook;
        const startCol = rook ? point((rookFile==="f"?"h":"a")+square[1],orientation)[0] : x0;
        const startRow = rook ? row : y0;
        const dragged = drop && drop.from===lastMove?.from && drop.to===square;
        const distance = moved ? Math.hypot(startCol-col,startRow-row) : 0;
        const returning = failedMove?.from===square;
        const [returnX,returnY] = returning && failedMove ? point(failedMove.to,orientation) : [col,row];
        const rollback=returning&&drop?.from===square&&drop.to===failedMove?.to;
        const style=returning?{
          "--dx":rollback?`calc(${(returnX-col)*100}% + ${drop.x}px)`:(returnX-col)*100+"%",
          "--dy":rollback?`calc(${(returnY-row)*100}% + ${drop.y}px)`:(returnY-row)*100+"%",
          "--scale":rollback?drop.scale:1,
        }:moved?{
          "--dx":dragged?drop.x+"px":(startCol-col)*100+"%",
          "--dy":dragged?drop.y+"px":(startRow-row)*100+"%",
          "--scale":dragged?drop.scale:1.045,
          "--duration":(dragged?(sprites?132:108):lessonArrows?300+distance*20:(sprites?160:135)+distance*12)+"ms",
        }:undefined;
        return <Cell sprites={sprites} key={sprites?i:square} square={square} index={i} stop={i===focusIndex}
          locked={sprites?undefined:locked} legal={target||undefined} active={active}
          reference={referenced?focusedReference===square?"focus":"true":undefined}
          label={square+label+(target?t(", destinazione possibile",", legal target"):"")}
          type={piece?.type} color={piece?.color}
          className={base+(active?" "+styles.active:"")+(guided?" "+styles.guided:"")+
            (moved||lastMove?.from===square?" "+styles.last:"")}
          travel={rollback?"rollback":moved&&!returning?dragged?"drop":lessonArrows?"lesson":"move":undefined}
          motionKey={sprites&&moved?positionId+":"+lastMove?.from:undefined}
          motion={returning?styles.returning:moved?styles.travel:""} style={style as CSSProperties}/>;
      })}
      {hint?.from && hint.to && <Guide key={hint.from+hint.to} from={hint.from} to={hint.to} side={orientation} kind={lessonArrows?"move":undefined} />}
      {lessonArrows?.map(({from,to})=><Guide key={"effect"+from+to} from={from} to={to} side={orientation} kind="effect"/>)}
    </div>
    <div className={styles.fileRail} aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i}>{files[flipped?7-i:i]}</span>)}</div>
    </Frame>
  );
}
