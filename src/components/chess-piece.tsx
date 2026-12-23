type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
type PieceColor = "w" | "b";

const FILL: Record<PieceColor, string> = {
  w: "#fffdf8",
  b: "#172433",
};

const STROKE: Record<PieceColor, string> = {
  w: "#1a2740",
  b: "#f7fbff",
};

function Base({ color }: { color: PieceColor }) {
  return (
    <path
      d="M12.5 52h39c1.7 0 3 1.2 3 2.8v1.6c0 1.6-1.3 2.8-3 2.8h-39c-1.7 0-3-1.2-3-2.8v-1.6c0-1.6 1.3-2.8 3-2.8Z"
      fill={FILL[color]}
      stroke={STROKE[color]}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  );
}

function Pawn({ color }: { color: PieceColor }) {
  return (
    <>
      <circle cx="32" cy="20" r="8.4" fill={FILL[color]} stroke={STROKE[color]} strokeWidth="2.5" />
      <path
        d="M25.2 30.4c.6-2.4 3.2-4 6.8-4s6.2 1.6 6.8 4c.4 1.8-.6 3.2-2.2 4.2 3.2 1.4 5.4 4 5.4 7.2H22c0-3.2 2.2-5.8 5.4-7.2-1.6-1-2.6-2.4-2.2-4.2Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Base color={color} />
    </>
  );
}

function Rook({ color }: { color: PieceColor }) {
  return (
    <>
      <path
        d="M16 12h6.4v5.4h4.8V12h9.6v5.4h4.8V12H48v12.4H16V12Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M19.2 24.4h25.6v18.4c0 2.2-1.6 4-3.8 4.4H22.999c-2.2-.4-3.8-2.2-3.8-4.4V24.4Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M22 30.5h20" stroke={STROKE[color]} strokeWidth="2.2" strokeLinecap="round" />
      <Base color={color} />
    </>
  );
}

function Knight({ color }: { color: PieceColor }) {
  return (
    <>
      <path
        d="M17.6 48.4c.4-8.2 3-14 7.6-17.6-3.6-.8-6.2-3.4-7-7.2 3.2.6 5.8-.4 7.6-2.8-3.4-1.4-5.2-4.4-5-8.4 4.6 1.8 8.4 1 11.4-2.2.6 3.6 2.8 6.2 6.6 7.4-1.6 2.2-1.8 4.6-.6 7 4.8 1.4 8.2 5.6 9.2 12.2.4 2.8 0 5.4-1.2 7.6H17.6Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M24.8 18.2c2.2.2 3.8 1.6 4.4 3.8"
        fill="none"
        stroke={STROKE[color]}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="27.8" cy="24.8" r="1.7" fill={STROKE[color]} />
      <path
        d="M20.8 27.6c1.8 1.2 3.8 1.4 5.8.6"
        fill="none"
        stroke={STROKE[color]}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Base color={color} />
    </>
  );
}

function Bishop({ color }: { color: PieceColor }) {
  return (
    <>
      <circle cx="32" cy="10.4" r="3.2" fill={FILL[color]} stroke={STROKE[color]} strokeWidth="2.3" />
      <path
        d="M32 14.2c2.2 3.4 8.8 8.2 8.8 16.2 0 6.2-3.6 10.2-8.8 11.6-5.2-1.4-8.8-5.4-8.8-11.6 0-8 6.6-12.8 8.8-16.2Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M28.2 24.8 35.8 33.2" stroke={STROKE[color]} strokeWidth="2.3" strokeLinecap="round" />
      <path
        d="M23.4 45.4h17.2c1.2 2 1.4 3.8.8 5.6H22.6c-.6-1.8-.4-3.6.8-5.6Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Base color={color} />
    </>
  );
}

function Queen({ color }: { color: PieceColor }) {
  return (
    <>
      <path
        d="M14.8 22.4 18.6 12.8l5.2 6.4L32 9.6l8.2 9.6 5.2-6.4 3.8 9.6-4.4 12.2H19.2L14.8 22.4Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="18.6" cy="12.2" r="2.5" fill={FILL[color]} stroke={STROKE[color]} strokeWidth="2" />
      <circle cx="32" cy="8.8" r="2.7" fill={FILL[color]} stroke={STROKE[color]} strokeWidth="2" />
      <circle cx="45.4" cy="12.2" r="2.5" fill={FILL[color]} stroke={STROKE[color]} strokeWidth="2" />
      <path
        d="M21.4 34.6h21.2l2.2 10.6c.4 2.2-1 4.2-3.2 4.6H22.4c-2.2-.4-3.6-2.4-3.2-4.6l2.2-10.6Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Base color={color} />
    </>
  );
}

function King({ color }: { color: PieceColor }) {
  return (
    <>
      <path
        d="M32 5.6v11.2M26.2 11.2h11.6"
        stroke={STROKE[color]}
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M23.2 22.4c0-3.2 3.8-5.6 8.8-5.6s8.8 2.4 8.8 5.6c0 2.2-1.4 4-3.8 5.2 4.2 1.4 7 4.6 7 8.8 0 5.2-5.2 9.2-12 9.2s-12-4-12-9.2c0-4.2 2.8-7.4 7-8.8-2.4-1.2-3.8-3-3.8-5.2Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M22.4 46h19.2c1.2 2 1.4 3.8.8 5.6H21.6c-.6-1.8-.4-3.6.8-5.6Z"
        fill={FILL[color]}
        stroke={STROKE[color]}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Base color={color} />
    </>
  );
}

const PIECES = {
  p: Pawn,
  n: Knight,
  b: Bishop,
  r: Rook,
  q: Queen,
  k: King,
};

export function ChessPiece({
  type,
  color,
}: {
  type: PieceType;
  color: PieceColor;
}) {
  const Piece = PIECES[type];
  return (
    <svg
      viewBox="0 0 64 64"
      className="relative z-10 h-[90%] w-[90%]"
      aria-hidden="true"
    >
      <Piece color={color} />
    </svg>
  );
}
