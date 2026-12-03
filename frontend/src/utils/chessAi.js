import {
  evaluateGameStatus,
  getAllLegalMoves,
  makeChessMove,
  opponentColor,
} from './chessLogic';

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 6, 12, 12, 6, 6, -10],
  [-10, 0, 12, 12, 12, 12, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [6, 12, 12, 12, 12, 12, 12, 6],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 6, 6, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_MAP = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_PST,
};

export const AI_LEVELS = [
  { level: 1, name: 'Beginner', eloLabel: '~600', depth: 1, noise: 170 },
  { level: 2, name: 'Casual', eloLabel: '~850', depth: 1, noise: 65 },
  { level: 3, name: 'Club', eloLabel: '~1100', depth: 2, noise: 30 },
  { level: 4, name: 'Intermediate', eloLabel: '~1350', depth: 2, noise: 0 },
  { level: 5, name: 'Advanced', eloLabel: '~1600', depth: 3, noise: 0 },
  { level: 6, name: 'Master', eloLabel: '~1850', depth: 3, noise: 0, endgameBoost: true },
];

export function evaluateBoard(board, perspectiveColor) {
  let score = 0;
  let pieceCount = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      pieceCount += 1;
      const pstRow = p.color === 'white' ? r : 7 - r;
      const val = (PIECE_VALUES[p.type] || 0) + (PST_MAP[p.type]?.[pstRow]?.[c] || 0);
      score += p.color === perspectiveColor ? val : -val;
    }
  }

  return { score, pieceCount };
}

function orderMoves(state, moves) {
  return [...moves].sort((a, b) => {
    const scoreMove = (m) => {
      let s = 0;
      if (m.isPromotion) s += 800;
      if (m.isCapture) {
        const victim = state.board[m.toRow]?.[m.toCol];
        const attacker = state.board[m.fromRow]?.[m.fromCol];
        s += 500 + (PIECE_VALUES[victim?.type] || 100) - (PIECE_VALUES[attacker?.type] || 0) * 0.1;
      }
      if (m.isCastle) s += 60;
      return s;
    };
    return scoreMove(b) - scoreMove(a);
  });
}

function alphabeta(state, depth, alpha, beta, maximizingPlayer, aiColor, budget) {
  budget.nodes += 1;

  const status = evaluateGameStatus(state);
  if (status.isGameOver) {
    if (status.status === 'checkmate') {
      return status.winner === aiColor ? 100000 + depth * 100 : -100000 - depth * 100;
    }
    return 0; // draw / stalemate
  }

  if (depth === 0 || budget.nodes >= budget.maxNodes) {
    return evaluateBoard(state.board, aiColor).score;
  }

  const moves = orderMoves(state, getAllLegalMoves(state, state.turn));

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const m of moves) {
      const res = makeChessMove(state, m.fromRow, m.fromCol, m.toRow, m.toCol, m.isPromotion ? 'q' : undefined);
      if (!res.valid) continue;
      const ev = alphabeta(res.nextState, depth - 1, alpha, beta, false, aiColor, budget);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  }

  let minEval = Infinity;
  for (const m of moves) {
    const res = makeChessMove(state, m.fromRow, m.fromCol, m.toRow, m.toCol, m.isPromotion ? 'q' : undefined);
    if (!res.valid) continue;
    const ev = alphabeta(res.nextState, depth - 1, alpha, beta, true, aiColor, budget);
    if (ev < minEval) minEval = ev;
    if (ev < beta) beta = ev;
    if (beta <= alpha) break;
  }
  return minEval;
}

export function chooseBestAiMove(state, level = 3) {
  const aiColor = state.turn;
  const config = AI_LEVELS.find((l) => l.level === Number(level)) || AI_LEVELS[2];
  const legalMoves = orderMoves(state, getAllLegalMoves(state, aiColor));
  if (legalMoves.length === 0) return null;

  const { pieceCount } = evaluateBoard(state.board, aiColor);
  const effectiveDepth =
    config.endgameBoost && pieceCount <= 12 ? config.depth + 1 : config.depth;

  const budget = { nodes: 0, maxNodes: level >= 5 ? 18000 : 8000 };

  let bestScore = -Infinity;
  const scoredMoves = [];

  for (const m of legalMoves) {
    const res = makeChessMove(
      state,
      m.fromRow,
      m.fromCol,
      m.toRow,
      m.toCol,
      m.isPromotion ? 'q' : undefined
    );
    if (!res.valid) continue;

    let score;
    if (res.status.isGameOver && res.status.status === 'checkmate' && res.status.winner === aiColor) {
      // Immediate mate always wins
      return {
        move: {
          fromRow: m.fromRow,
          fromCol: m.fromCol,
          toRow: m.toRow,
          toCol: m.toCol,
          promotion: m.isPromotion ? 'q' : undefined,
        },
        evalCp: 100000,
      };
    }

    score = alphabeta(
      res.nextState,
      Math.max(0, effectiveDepth - 1),
      -Infinity,
      Infinity,
      false,
      aiColor,
      budget
    );

    const noisyScore = config.noise > 0 ? score + (Math.random() * 2 - 1) * config.noise : score;
    scoredMoves.push({ m, score: noisyScore, pureScore: score });
    if (noisyScore > bestScore) bestScore = noisyScore;
  }

  scoredMoves.sort((a, b) => b.score - a.score);
  const chosen = scoredMoves[0];

  return {
    move: {
      fromRow: chosen.m.fromRow,
      fromCol: chosen.m.fromCol,
      toRow: chosen.m.toRow,
      toCol: chosen.m.toCol,
      promotion: chosen.m.isPromotion ? 'q' : undefined,
    },
    evalCp: chosen.pureScore,
    opponent: opponentColor(aiColor),
  };
}
