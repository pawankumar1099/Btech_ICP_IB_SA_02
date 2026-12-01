import { describe, expect, it } from 'vitest';
import {
  boardToFen,
  createInitialGameState,
  getLegalMovesForSquare,
  makeChessMove,
  squareToCoords,
} from '../chessLogic';

function playSequence(moves) {
  let state = createInitialGameState();
  let lastResult = null;
  for (const [fromSq, toSq, promo] of moves) {
    const f = squareToCoords(fromSq);
    const t = squareToCoords(toSq);
    lastResult = makeChessMove(state, f.row, f.col, t.row, t.col, promo);
    expect(lastResult.valid).toBe(true);
    state = lastResult.nextState;
  }
  return { state, lastResult };
}

describe('ChessLogic Engine', () => {
  it('generates standard initial FEN and 20 opening moves for white', () => {
    const state = createInitialGameState();
    expect(boardToFen(state)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

    let total = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        total += getLegalMovesForSquare(state, r, c).length;
      }
    }
    expect(total).toBe(20);
  });

  it('prevents path jumping for rooks/bishops/queens while allowing knights to jump', () => {
    const state = createInitialGameState();
    const rookFrom = squareToCoords('a1');
    const knightFrom = squareToCoords('b1');
    expect(getLegalMovesForSquare(state, rookFrom.row, rookFrom.col)).toHaveLength(0);
    expect(getLegalMovesForSquare(state, knightFrom.row, knightFrom.col)).toHaveLength(2);
  });

  it('detects Fool’s Mate checkmate accurately', () => {
    const { lastResult } = playSequence([
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ]);
    expect(lastResult.moveMeta.san).toBe('Qh4#');
    expect(lastResult.status.isGameOver).toBe(true);
    expect(lastResult.status.status).toBe('checkmate');
    expect(lastResult.status.winner).toBe('black');
  });

  it('supports kingside castling when path is clear and safe', () => {
    const { state, lastResult } = playSequence([
      ['e2', 'e4'],
      ['e7', 'e5'],
      ['g1', 'f3'],
      ['b8', 'c6'],
      ['f1', 'c4'],
      ['g8', 'f6'],
      ['e1', 'g1'],
    ]);
    expect(lastResult.moveMeta.san).toBe('O-O');
    const rookSquare = squareToCoords('f1');
    expect(state.board[rookSquare.row][rookSquare.col]).toEqual({ type: 'r', color: 'white' });
  });

  it('supports en passant capture', () => {
    const { state, lastResult } = playSequence([
      ['e2', 'e4'],
      ['a7', 'a6'],
      ['e4', 'e5'],
      ['d7', 'd5'],
      ['e5', 'd6'],
    ]);
    expect(lastResult.moveMeta.san).toBe('exd6');
    const capturedPawnSq = squareToCoords('d5');
    expect(state.board[capturedPawnSq.row][capturedPawnSq.col]).toBeNull();
  });

  it('supports pawn promotion to queen or knight', () => {
    const state = createInitialGameState();
    // Clear black pieces on a8/b7 and place white pawn on a7
    state.board[0][0] = null;
    state.board[1][0] = { type: 'p', color: 'white' };
    state.board[6][0] = null;

    const from = squareToCoords('a7');
    const to = squareToCoords('a8');
    const result = makeChessMove(state, from.row, from.col, to.row, to.col, 'n');
    expect(result.valid).toBe(true);
    expect(result.moveMeta.san).toBe('a8=N');
    expect(result.nextState.board[to.row][to.col]).toEqual({ type: 'n', color: 'white' });
  });

  it('blocks moves that leave own king in check', () => {
    const state = createInitialGameState();
    // Put white king on e1, white knight on e2, black rook on e8 (pinned!)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) state.board[r][c] = null;
    }
    state.board[7][4] = { type: 'k', color: 'white' };
    state.board[6][4] = { type: 'n', color: 'white' };
    state.board[0][4] = { type: 'r', color: 'black' };
    state.board[0][0] = { type: 'k', color: 'black' };

    const knightMoves = getLegalMovesForSquare(state, 6, 4);
    expect(knightMoves).toHaveLength(0);
  });
});
