import { describe, expect, it } from 'vitest';
import { createInitialGameState, makeChessMove, squareToCoords } from '../chessLogic';
import { chooseBestAiMove } from '../chessAi';

describe('Chess AI Engine', () => {
  it('returns a legal opening move across difficulty levels 1-6', () => {
    const state = createInitialGameState();
    for (let level = 1; level <= 6; level++) {
      const res = chooseBestAiMove(state, level);
      expect(res).not.toBeNull();
      const applied = makeChessMove(
        state,
        res.move.fromRow,
        res.move.fromCol,
        res.move.toRow,
        res.move.toCol,
        res.move.promotion
      );
      expect(applied.valid).toBe(true);
    }
  });

  it('finds immediate checkmate-in-1 when available', () => {
    const state = createInitialGameState();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) state.board[r][c] = null;
    }
    // Black king trapped on h8, white queen on f7 + white king on g6 -> Qg7# or Qh7#
    state.board[0][7] = { type: 'k', color: 'black' };
    state.board[1][5] = { type: 'q', color: 'white' };
    state.board[2][6] = { type: 'k', color: 'white' };
    state.turn = 'white';

    const res = chooseBestAiMove(state, 4);
    expect(res).not.toBeNull();
    const applied = makeChessMove(
      state,
      res.move.fromRow,
      res.move.fromCol,
      res.move.toRow,
      res.move.toCol
    );
    expect(applied.valid).toBe(true);
    expect(applied.status.status).toBe('checkmate');
  });

  it('captures an undefended hanging queen', () => {
    const state = createInitialGameState();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) state.board[r][c] = null;
    }
    state.board[7][4] = { type: 'k', color: 'white' };
    state.board[0][4] = { type: 'k', color: 'black' };
    // White rook on d1, black queen hanging on d5
    state.board[7][3] = { type: 'r', color: 'white' };
    state.board[3][3] = { type: 'q', color: 'black' };
    state.turn = 'white';

    const res = chooseBestAiMove(state, 4);
    const target = squareToCoords('d5');
    expect(res.move.toRow).toBe(target.row);
    expect(res.move.toCol).toBe(target.col);
  });
});
