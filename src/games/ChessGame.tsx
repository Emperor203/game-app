import { useState, useRef, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { peerSync } from '../utils/peerSync';

type Color = 'w' | 'b';
type PieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
interface Piece {
  type: PieceType;
  color: Color;
}

const PIECE_VALUE: Record<PieceType, number> = {
  P: 10, N: 30, B: 32, R: 50, Q: 90, K: 900,
};

function ChessPieceSvg({ type, color }: { type: PieceType; color: Color }) {
  const fill = color === 'w' ? '#FFFFFF' : '#1E293B';
  const stroke = color === 'w' ? '#1E293B' : '#0F172A';
  const detail = color === 'w' ? '#1E293B' : '#CBD5E1';

  return (
    <svg viewBox="0 0 45 45" className="w-[82%] h-[82%] drop-shadow-sm select-none">
      {type === 'P' && (
        <path
          d="M22.5 9 C19.5 9 17 11.5 17 14.5 C17 16.5 18 18.2 19.5 19.2 C16.5 21 15 24.5 15 28.5 L12 36 L33 36 L30 28.5 C30 24.5 28.5 21 25.5 19.2 C27 18.2 28 16.5 28 14.5 C28 11.5 25.5 9 22.5 9 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M11 36 L34 36 L32 32 L13 32 Z" />
          <path d="M14 32 L14 17 L31 17 L31 32 Z" />
          <path d="M11 17 L11 10 L16 10 L16 13 L20 13 L20 10 L25 10 L25 13 L29 13 L29 10 L34 10 L34 17 Z" />
        </g>
      )}
      {type === 'N' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M12 36 L33 36 L31 31 C31 23 28 15 22 11 L20 8 L17 12 C13 14 10 19 11 23 L16 22 L15 26 C15 29 13 31 12 36 Z" />
          <circle cx="17.5" cy="16.5" r="1.4" fill={detail} stroke="none" />
        </g>
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M12 36 L33 36 L30 31 L15 31 Z" />
          <path d="M16 31 C14 25 16 17 22.5 12 C29 17 31 25 29 31 Z" />
          <circle cx="22.5" cy="9.5" r="2.5" />
          <path d="M19.5 22 L25.5 22 M22.5 19 L22.5 25" stroke={detail} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M11 36 L34 36 L32 31 L13 31 Z" />
          <path d="M13 31 L9 15 L17 22 L22.5 12 L28 22 L36 15 L32 31 Z" />
          <circle cx="9" cy="13" r="2" />
          <circle cx="22.5" cy="10" r="2.2" />
          <circle cx="36" cy="13" r="2" />
        </g>
      )}
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M22.5 7 L22.5 14 M19 10.5 L26 10.5" stroke={color === 'w' ? '#1E293B' : '#FFFFFF'} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 36 L33 36 L31 31 L14 31 Z" />
          <path d="M14 31 C10 24 12 16 18 16 C20 16 21.5 17.5 22.5 19 C23.5 17.5 25 16 27 16 C33 16 35 24 31 31 Z" />
        </g>
      )}
    </svg>
  );
}

function createBoard(): (Piece | null)[][] {
  const b: (Piece | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back: PieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = { type: back[c], color: 'b' };
    b[1][c] = { type: 'P', color: 'b' };
    b[6][c] = { type: 'P', color: 'w' };
    b[7][c] = { type: back[c], color: 'w' };
  }
  return b;
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getPseudoMoves(board: (Piece | null)[][], r: number, c: number): [number, number][] {
  const p = board[r][c];
  if (!p) return [];
  const moves: [number, number][] = [];

  const slide = (dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push([nr, nc]);
        } else {
          if (target.color !== p.color) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (p.type === 'P') {
    const dir = p.color === 'w' ? -1 : 1;
    const startRow = p.color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc)) {
        const t = board[r + dir][c + dc];
        if (t && t.color !== p.color) moves.push([r + dir, c + dc]);
      }
    }
  } else if (p.type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) moves.push([nr, nc]);
    }
  } else if (p.type === 'B') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  } else if (p.type === 'R') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.type === 'Q') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) moves.push([nr, nc]);
      }
    }
  }
  return moves;
}

function findKing(board: (Piece | null)[][], color: Color): [number, number] | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'K') return [r, c];
    }
  }
  return null;
}

function isInCheck(board: (Piece | null)[][], color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  const enemy: Color = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === enemy) {
        const moves = getPseudoMoves(board, r, c);
        if (moves.some(([mr, mc]) => mr === king[0] && mc === king[1])) return true;
      }
    }
  }
  return false;
}

function applyMove(board: (Piece | null)[][], fr: number, fc: number, tr: number, tc: number) {
  const next = board.map((r) => [...r]);
  const moving = next[fr][fc]!;
  const captured = next[tr][tc];
  next[fr][fc] = null;
  if (moving.type === 'P' && (tr === 0 || tr === 7)) {
    next[tr][tc] = { type: 'Q', color: moving.color };
  } else {
    next[tr][tc] = moving;
  }
  return { next, captured };
}

function getLegalMovesForPiece(board: (Piece | null)[][], r: number, c: number): [number, number][] {
  const p = board[r][c];
  if (!p) return [];
  return getPseudoMoves(board, r, c).filter(([tr, tc]) => {
    if (board[tr][tc]?.type === 'K') return false; // Never capture King directly
    const { next } = applyMove(board, r, c, tr, tc);
    return !isInCheck(next, p.color);
  });
}

function getAllLegalMoves(board: (Piece | null)[][], color: Color) {
  const all: { fr: number; fc: number; tr: number; tc: number }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color) {
        for (const [tr, tc] of getLegalMovesForPiece(board, r, c)) {
          all.push({ fr: r, fc: c, tr, tc });
        }
      }
    }
  }
  return all;
}

const BOT_ELOS = [
  { elo: 400, label: '400 Новичок' },
  { elo: 800, label: '800 Любитель' },
  { elo: 1200, label: '1200 Клуб' },
  { elo: 1600, label: '1600 Мастер' },
];

function evaluateMaterial(board: (Piece | null)[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const center = (3.5 - Math.abs(3.5 - r)) * 0.4 + (3.5 - Math.abs(3.5 - c)) * 0.4;
      const val = PIECE_VALUE[p.type] + center;
      score += p.color === 'b' ? val : -val;
    }
  }
  return score;
}

function calcNewElo(playerElo: number, botElo: number, actualScore: 1 | 0.5 | 0): number {
  const expected = 1 / (1 + Math.pow(10, (botElo - playerElo) / 400));
  return Math.max(100, Math.round(playerElo + 32 * (actualScore - expected)));
}

type MoveBadge = 'brilliant' | 'great' | 'mistake' | 'blunder';

interface LastMoveInfo {
  r: number;
  c: number;
  badge: MoveBadge | null;
}

interface HistoryEntry {
  board: (Piece | null)[][];
  lastMove: LastMoveInfo | null;
  mover: Color | null;
}

const BADGE_STYLE: Record<MoveBadge, { text: string; bg: string; label: string }> = {
  brilliant: { text: '!!', bg: '#1BACA6', label: 'Бриллиантовый ход!' },
  great: { text: '!', bg: '#5C8BB0', label: 'Отличный ход!' },
  mistake: { text: '?', bg: '#E6912C', label: 'Ошибка' },
  blunder: { text: '??', bg: '#CA3431', label: 'Зевок!' },
};

// Evaluate move quality from White's perspective (only returns badge for notable moves, null for normal moves)
function classifyPlayerMove(
  beforeBoard: (Piece | null)[][],
  afterBoard: (Piece | null)[][],
  movingColor: Color,
  tr: number,
  tc: number
): MoveBadge | null {
  const opp: Color = movingColor === 'w' ? 'b' : 'w';
  const oppLegal = getAllLegalMoves(afterBoard, opp);
  const givesCheck = isInCheck(afterBoard, opp);

  // Checkmate is always Brilliant !!
  if (givesCheck && oppLegal.length === 0) return 'brilliant';

  const matBefore = evaluateMaterial(beforeBoard); // positive = black ahead, negative = white ahead
  // Compute opponent's best reply score
  let worstAfterReply = evaluateMaterial(afterBoard);
  for (const om of oppLegal) {
    const { next } = applyMove(afterBoard, om.fr, om.fc, om.tr, om.tc);
    const val = evaluateMaterial(next);
    if (movingColor === 'w') {
      if (val > worstAfterReply) worstAfterReply = val; // black maximizes
    } else {
      if (val < worstAfterReply) worstAfterReply = val; // white minimizes
    }
  }

  // Swing from mover's perspective (positive = mover improved)
  const swing = movingColor === 'w' ? matBefore - worstAfterReply : worstAfterReply - matBefore;

  const movedPiece = afterBoard[tr][tc];
  const capturedBefore = beforeBoard[tr][tc];
  // Check if the moved piece is left under attack (sacrifice!) on the destination square
  const oppCanCaptureMoved = oppLegal.some((om) => om.tr === tr && om.tc === tc);
  const isSacrifice =
    oppCanCaptureMoved &&
    movedPiece &&
    PIECE_VALUE[movedPiece.type] >= 30 &&
    (!capturedBefore || PIECE_VALUE[capturedBefore.type] < PIECE_VALUE[movedPiece.type]);

  // Brilliant (!!): true winning sacrifice that still gains >= +15 after opponent's best reply!
  if (isSacrifice && swing >= 15) {
    return 'brilliant';
  }
  // Great (!): clear material win (>= +10)
  if (swing >= 10) return 'great';
  // Blunder (??): loses a minor piece/rook/queen (>= 28)
  if (swing <= -28) return 'blunder';
  // Mistake (?): loses a pawn+ (>= 10)
  if (swing <= -10) return 'mistake';

  // Normal move -> no sticker/badge!
  return null;
}

export function ChessGame({ onBack }: { onBack: () => void }) {
  const isOnline = peerSync.connected;
  const myColor: Color = peerSync.isHost ? 'w' : 'b';
  const [mode, setMode] = useState<'ai' | 'pvp'>(isOnline ? 'pvp' : 'ai');
  const [botElo, setBotElo] = useState<number>(800);
  const [playerElo, setPlayerElo] = useState<number>(() => Number(localStorage.getItem('chess_elo') || '800'));
  const [eloDelta, setEloDelta] = useState<number | null>(null);
  const [board, setBoard] = useState<(Piece | null)[][]>(() => createBoard());
  const [turn, setTurn] = useState<Color>('w');
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [inCheck, setInCheck] = useState<Color | null>(null);
  const [result, setResult] = useState<'w' | 'b' | 'draw' | null>(null);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => [{ board: createBoard(), lastMove: null, mover: null }]);
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<[number, number] | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const clearAiTimer = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  };

  useEffect(() => () => clearAiTimer(), []);

  useEffect(() => {
    if (!isOnline) return;
    return peerSync.subscribeMessages((msg) => {
      if (msg.type === 'MOVE' && msg.gameId === 'chess') {
        const { nextBoard, nextTurn } = msg.payload as {
          nextBoard: (Piece | null)[][];
          nextTurn: Color;
        };
        setBoard(nextBoard);
        setSelected(null);
        sfx.move();
        if (!evaluateTurnState(nextBoard, nextTurn)) {
          setTurn(nextTurn);
        }
      } else if (msg.type === 'RESTART' && msg.gameId === 'chess') {
        setBoard(createBoard());
        setTurn('w');
        setSelected(null);
        setInCheck(null);
        setResult(null);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const reset = (nextMode = mode) => {
    clearAiTimer();
    setMode(nextMode);
    setBoard(createBoard());
    setTurn('w');
    setSelected(null);
    setInCheck(null);
    setDragFrom(null);
    setDragPos(null);
    setEloDelta(null);
    setLastMove(null);
    setHistory([{ board: createBoard(), lastMove: null, mover: null }]);
    setReviewIdx(null);
    setResult(null);
    if (isOnline) {
      peerSync.send({ type: 'RESTART', gameId: 'chess' });
    }
  };

  const validTargets = selected ? getLegalMovesForPiece(board, selected[0], selected[1]) : [];

  const updateEloOnFinish = (res: 'w' | 'b' | 'draw') => {
    if (mode !== 'ai') return;
    const score: 1 | 0.5 | 0 = res === 'w' ? 1 : res === 'draw' ? 0.5 : 0;
    const nextElo = calcNewElo(playerElo, botElo, score);
    setEloDelta(nextElo - playerElo);
    setPlayerElo(nextElo);
    localStorage.setItem('chess_elo', String(nextElo));
  };

  const evaluateTurnState = (nextBoard: (Piece | null)[][], nextTurn: Color): boolean => {
    const checkNow = isInCheck(nextBoard, nextTurn);
    const legal = getAllLegalMoves(nextBoard, nextTurn);
    setInCheck(checkNow ? nextTurn : null);

    if (legal.length === 0) {
      if (checkNow) {
        const winColor: Color = nextTurn === 'w' ? 'b' : 'w';
        setResult(winColor);
        updateEloOnFinish(winColor);
        if (winColor === 'w') sfx.win();
        else sfx.lose();
      } else {
        setResult('draw');
        updateEloOnFinish('draw');
        sfx.move();
      }
      return true;
    }
    return false;
  };

  const runAiMove = (currentBoard: (Piece | null)[][]) => {
    clearAiTimer();
    aiTimerRef.current = window.setTimeout(() => {
      const legal = getAllLegalMoves(currentBoard, 'b');
      if (legal.length === 0) {
        evaluateTurnState(currentBoard, 'b');
        return;
      }

      let bestAction = legal[0];

      if (botElo <= 400) {
        // 400 Elo: mostly random with slight capture preference
        const caps = legal.filter((m) => currentBoard[m.tr][m.tc] !== null);
        if (caps.length > 0 && Math.random() < 0.5) {
          bestAction = caps[Math.floor(Math.random() * caps.length)];
        } else {
          bestAction = legal[Math.floor(Math.random() * legal.length)];
        }
      } else if (botElo <= 800) {
        // 800 Elo: 1-ply greedy captures & checks
        let bestScore = -99999;
        for (const m of legal) {
          const { next } = applyMove(currentBoard, m.fr, m.fc, m.tr, m.tc);
          let sc = evaluateMaterial(next) + Math.random() * 6;
          if (isInCheck(next, 'w')) sc += 15;
          if (sc > bestScore) {
            bestScore = sc;
            bestAction = m;
          }
        }
      } else {
        // 1200 / 1600 Elo: 2-ply minimax lookahead (checks opponent's best reply!)
        let bestScore = -999999;
        const noise = botElo >= 1600 ? 0.5 : 4;
        for (const m of legal) {
          const { next } = applyMove(currentBoard, m.fr, m.fc, m.tr, m.tc);
          const oppMoves = getAllLegalMoves(next, 'w');
          let worstReply = 999999;
          if (oppMoves.length === 0) {
            worstReply = isInCheck(next, 'w') ? 100000 : 0;
          } else {
            for (const om of oppMoves) {
              const { next: afterOpp } = applyMove(next, om.fr, om.fc, om.tr, om.tc);
              const val = evaluateMaterial(afterOpp);
              if (val < worstReply) worstReply = val;
            }
          }
          const score = worstReply + Math.random() * noise;
          if (score > bestScore) {
            bestScore = score;
            bestAction = m;
          }
        }
      }

      const { next, captured } = applyMove(currentBoard, bestAction.fr, bestAction.fc, bestAction.tr, bestAction.tc);
      const aiBadge = classifyPlayerMove(currentBoard, next, 'b', bestAction.tr, bestAction.tc);
      const aiMoveInfo: LastMoveInfo = { r: bestAction.tr, c: bestAction.tc, badge: aiBadge };
      if (captured) sfx.hit();
      else sfx.move();
      setLastMove(aiMoveInfo);
      setHistory((prev) => [...prev, { board: next, lastMove: aiMoveInfo, mover: 'b' }]);
      setBoard(next);

      if (!evaluateTurnState(next, 'w')) {
        setTurn('w');
      }
    }, 380);
  };

  const handleCell = (r: number, c: number) => {
    if (result) return;
    if (isOnline && turn !== myColor) return;
    if (!isOnline && mode === 'ai' && turn === 'b') return;

    const isTarget = validTargets.some(([tr, tc]) => tr === r && tc === c);
    if (selected && isTarget) {
      const { next, captured } = applyMove(board, selected[0], selected[1], r, c);
      const badge = classifyPlayerMove(board, next, turn, r, c);
      const moveInfo: LastMoveInfo = { r, c, badge };
      if (badge === 'brilliant') sfx.score();
      else if (captured) sfx.hit();
      else sfx.move();
      setLastMove(moveInfo);
      setHistory((prev) => [...prev, { board: next, lastMove: moveInfo, mover: turn }]);
      setBoard(next);
      setSelected(null);

      const nextTurn: Color = turn === 'w' ? 'b' : 'w';
      if (isOnline) {
        peerSync.send({ type: 'MOVE', gameId: 'chess', payload: { nextBoard: next, nextTurn } });
      }
      if (evaluateTurnState(next, nextTurn)) return;

      setTurn(nextTurn);
      if (!isOnline && mode === 'ai' && nextTurn === 'b') {
        runAiMove(next);
      }
      return;
    }

    if (board[r][c]?.color === turn) {
      sfx.click();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const handlePointerDownCell = (r: number, c: number, e: React.PointerEvent) => {
    if (result) return;
    if (isOnline && turn !== myColor) return;
    if (!isOnline && mode === 'ai' && turn === 'b') return;
    if (board[r][c]?.color !== turn) return;

    sfx.click();
    setSelected([r, c]);
    setDragFrom([r, c]);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    if (!dragFrom) return;
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleBoardPointerUp = (e: React.PointerEvent) => {
    if (!dragFrom || !boardRef.current) {
      setDragFrom(null);
      setDragPos(null);
      return;
    }
    const rect = boardRef.current.getBoundingClientRect();
    const col = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    const row = Math.floor(((e.clientY - rect.top) / rect.height) * 8);

    const from = dragFrom;
    setDragFrom(null);
    setDragPos(null);

    if (row >= 0 && row < 8 && col >= 0 && col < 8 && (row !== from[0] || col !== from[1])) {
      const legal = getLegalMovesForPiece(board, from[0], from[1]);
      if (legal.some(([tr, tc]) => tr === row && tc === col)) {
        const { next, captured } = applyMove(board, from[0], from[1], row, col);
        const badge = classifyPlayerMove(board, next, turn, row, col);
        const moveInfo: LastMoveInfo = { r: row, c: col, badge };
        if (badge === 'brilliant') sfx.score();
        else if (captured) sfx.hit();
        else sfx.move();
        setLastMove(moveInfo);
        setHistory((prev) => [...prev, { board: next, lastMove: moveInfo, mover: turn }]);
        setBoard(next);
        setSelected(null);

        const nextTurn: Color = turn === 'w' ? 'b' : 'w';
        if (isOnline) {
          peerSync.send({ type: 'MOVE', gameId: 'chess', payload: { nextBoard: next, nextTurn } });
        }
        if (evaluateTurnState(next, nextTurn)) return;

        setTurn(nextTurn);
        if (!isOnline && mode === 'ai' && nextTurn === 'b') {
          runAiMove(next);
        }
      }
    }
  };

  const displayEntry = reviewIdx !== null ? history[reviewIdx] : null;
  const displayBoard = displayEntry ? displayEntry.board : board;
  const displayLastMove = displayEntry ? displayEntry.lastMove : lastMove;
  const checkedKing = reviewIdx === null && inCheck ? findKing(board, inCheck) : null;

  const whiteMoves = history.filter((h) => h.mover === 'w');
  const reviewStats = {
    brilliant: whiteMoves.filter((h) => h.lastMove?.badge === 'brilliant').length,
    great: whiteMoves.filter((h) => h.lastMove?.badge === 'great').length,
    mistake: whiteMoves.filter((h) => h.lastMove?.badge === 'mistake').length,
    blunder: whiteMoves.filter((h) => h.lastMove?.badge === 'blunder').length,
  };
  const accuracy =
    whiteMoves.length === 0
      ? 100
      : Math.max(
          15,
          Math.round(
            100 -
              ((reviewStats.mistake * 12 + reviewStats.blunder * 25) / whiteMoves.length) * 3
          )
        );

  return (
    <GameShell
      title="Шахматы"
      accentColor="#4A6572"
      onBack={() => { clearAiTimer(); onBack(); }}
      onRestart={() => reset(mode)}
      rightBadge={mode === 'ai' ? `Ваш Эло: ${playerElo} | Бот: ${botElo}` : 'На двоих'}
    >
      <div
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerUp}
        className="flex-1 flex flex-col items-center justify-center p-2.5 max-w-md mx-auto w-full gap-2 touch-none select-none"
      >
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl">
          <button
            onClick={() => { sfx.click(); reset('ai'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'ai' ? 'bg-[#4A6572] text-white' : 'text-slate-400'}`}
          >
            Против бота
          </button>
          <button
            onClick={() => { sfx.click(); reset('pvp'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'pvp' ? 'bg-[#4A6572] text-white' : 'text-slate-400'}`}
          >
            Вдвоём на 1 экране
          </button>
        </div>

        {mode === 'ai' && (
          <div className="grid grid-cols-4 gap-1 w-full bg-[#0F1E33] p-1 rounded-xl">
            {BOT_ELOS.map((b) => (
              <button
                key={b.elo}
                onClick={() => { sfx.click(); setBotElo(b.elo); }}
                className={`py-1 rounded-lg text-[10px] font-bold transition ${
                  botElo === b.elo ? 'bg-amber-500 text-slate-900' : 'text-slate-400'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        <div
          className={`w-full rounded-xl py-1.5 text-center text-xs font-black ${
            result === 'w'
              ? 'bg-emerald-500'
              : result === 'b'
              ? 'bg-rose-500'
              : result === 'draw'
              ? 'bg-amber-500'
              : inCheck
              ? 'bg-rose-600 animate-pulse'
              : 'bg-[#1B3152]'
          }`}
        >
          {result === 'w'
            ? `ШАХ И МАТ! Победа Белых! ${eloDelta !== null ? `(${eloDelta >= 0 ? '+' : ''}${eloDelta} Эло)` : ''}`
            : result === 'b'
            ? `${mode === 'ai' ? 'ШАХ И МАТ! Бот победил!' : 'ШАХ И МАТ! Победа Чёрных!'} ${eloDelta !== null ? `(${eloDelta} Эло)` : ''}`
            : result === 'draw'
            ? 'ПАТ! Ничья'
            : inCheck === 'w'
            ? 'ШАХ Белым! Защитите короля'
            : inCheck === 'b'
            ? 'ШАХ Чёрным!'
            : turn === 'w'
            ? 'Ход Белых'
            : mode === 'ai' ? 'Бот думает...' : 'Ход Чёрных'}
        </div>

        <div
          ref={boardRef}
          className="w-full aspect-square rounded-2xl overflow-hidden border-4 border-[#6B4423] grid grid-cols-8 grid-rows-8 shadow-2xl touch-none"
        >
          {displayBoard.map((row, r) =>
            row.map((cell, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSel = reviewIdx === null && selected?.[0] === r && selected?.[1] === c;
              const isDragged = reviewIdx === null && dragFrom?.[0] === r && dragFrom?.[1] === c;
              const isTarget = reviewIdx === null && validTargets.some(([tr, tc]) => tr === r && tc === c);
              const isKingDanger = checkedKing?.[0] === r && checkedKing?.[1] === c;

              return (
                <button
                  key={`${r}-${c}`}
                  onPointerDown={(e) => reviewIdx === null && handlePointerDownCell(r, c, e)}
                  onClick={() => reviewIdx === null && handleCell(r, c)}
                  className={`aspect-square w-full h-full flex items-center justify-center relative ${
                    isKingDanger
                      ? 'bg-rose-500'
                      : isDark
                      ? 'bg-[#B58863]'
                      : 'bg-[#F0D9B5]'
                  } ${isSel ? 'ring-4 ring-inset ring-amber-400' : ''}`}
                >
                  {isTarget && !cell && (
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-600/75 shadow-sm z-10" />
                  )}
                  {isTarget && cell && (
                    <span className="absolute inset-0.5 rounded-md border-4 border-rose-500/90 pointer-events-none z-10" />
                  )}
                  {cell && !isDragged && <ChessPieceSvg type={cell.type} color={cell.color} />}
                  {displayLastMove && displayLastMove.r === r && displayLastMove.c === c && displayLastMove.badge && (
                    <span
                      title={BADGE_STYLE[displayLastMove.badge].label}
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-md border border-white/80 z-20 pointer-events-none"
                      style={{ backgroundColor: BADGE_STYLE[displayLastMove.badge].bg }}
                    >
                      {BADGE_STYLE[displayLastMove.badge].text}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Game Review Panel (after game ends) */}
        {result && (
          <div className="w-full rounded-2xl bg-[#0F1E33] border border-[#27466E] p-2.5 space-y-2">
            {reviewIdx === null ? (
              <button
                onClick={() => { sfx.click(); setReviewIdx(history.length - 1); }}
                className="w-full py-2 rounded-xl bg-[#1BACA6] hover:bg-[#20C9C2] text-white font-black text-xs uppercase tracking-wider shadow"
              >
                📊 Разбор партии (Точность {accuracy}%)
              </button>
            ) : (
              <>
                <div className="flex items-center justify-between text-[11px] font-bold px-1">
                  <span className="text-sky-300">Точность: {accuracy}%</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#1BACA6]">!! {reviewStats.brilliant}</span>
                    <span className="text-[#5C8BB0]">! {reviewStats.great}</span>
                    <span className="text-[#E6912C]">? {reviewStats.mistake}</span>
                    <span className="text-[#CA3431]">?? {reviewStats.blunder}</span>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  <button
                    onClick={() => { sfx.click(); setReviewIdx(0); }}
                    disabled={reviewIdx <= 0}
                    className="py-1.5 rounded-lg bg-[#1B3152] disabled:opacity-40 font-black text-xs"
                  >
                    ⏮
                  </button>
                  <button
                    onClick={() => { sfx.click(); setReviewIdx(Math.max(0, reviewIdx - 1)); }}
                    disabled={reviewIdx <= 0}
                    className="py-1.5 rounded-lg bg-[#1B3152] disabled:opacity-40 font-black text-xs"
                  >
                    ◀
                  </button>
                  <div className="flex items-center justify-center text-xs font-black text-slate-300">
                    {reviewIdx}/{history.length - 1}
                  </div>
                  <button
                    onClick={() => { sfx.click(); setReviewIdx(Math.min(history.length - 1, reviewIdx + 1)); }}
                    disabled={reviewIdx >= history.length - 1}
                    className="py-1.5 rounded-lg bg-[#1B3152] disabled:opacity-40 font-black text-xs"
                  >
                    ▶
                  </button>
                  <button
                    onClick={() => { sfx.click(); setReviewIdx(history.length - 1); }}
                    disabled={reviewIdx >= history.length - 1}
                    className="py-1.5 rounded-lg bg-[#1B3152] disabled:opacity-40 font-black text-xs"
                  >
                    ⏭
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {dragFrom && dragPos && board[dragFrom[0]][dragFrom[1]] && (
          <div
            className="fixed z-50 pointer-events-none w-12 h-12 flex items-center justify-center"
            style={{
              left: dragPos.x,
              top: dragPos.y,
              transform: 'translate(-50%, -50%) scale(1.2)',
            }}
          >
            <ChessPieceSvg
              type={board[dragFrom[0]][dragFrom[1]]!.type}
              color={board[dragFrom[0]][dragFrom[1]]!.color}
            />
          </div>
        )}
      </div>
    </GameShell>
  );
}
