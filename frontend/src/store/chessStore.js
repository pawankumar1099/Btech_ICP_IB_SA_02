import { create } from 'zustand';
import {
  boardToFen,
  createInitialGameState,
  evaluateGameStatus,
  getLegalMovesForSquare,
  makeChessMove,
} from '@/utils/chessLogic';
import { playChessSound } from '@/utils/sounds';

const STORAGE_KEY = 'chessnerds_active_game';

function saveLocalRecovery(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalRecovery() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalRecovery() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const useChessStore = create((set, get) => {
  const initialState = createInitialGameState();

  return {
    gameState: initialState,
    history: [
      {
        ...initialState,
        lastMove: null,
        fen: boardToFen(initialState),
      },
    ],
    viewIndex: null, // null = live
    notation: [],
    selectedSquare: null,
    legalMoves: [],
    lastMove: null,
    pendingPromotion: null,
    gameStatus: { isGameOver: false, status: 'active', winner: null, inCheck: false },
    drawOfferedBy: null,
    roomId: null,
    playerColor: 'white',
    isResultSaved: false,

    initNewGame: ({ roomId, playerColor = 'white' } = {}) => {
      const fresh = createInitialGameState();
      const firstEntry = { ...fresh, lastMove: null, fen: boardToFen(fresh) };
      set({
        gameState: fresh,
        history: [firstEntry],
        viewIndex: null,
        notation: [],
        selectedSquare: null,
        legalMoves: [],
        lastMove: null,
        pendingPromotion: null,
        gameStatus: { isGameOver: false, status: 'active', winner: null, inCheck: false },
        drawOfferedBy: null,
        roomId: roomId || null,
        playerColor,
        isResultSaved: false,
      });
      if (roomId) {
        saveLocalRecovery({
          roomId,
          playerColor,
          gameState: fresh,
          history: [firstEntry],
          notation: [],
          lastMove: null,
        });
      }
    },

    restoreGame: (saved) => {
      if (!saved?.gameState) return;
      const status = evaluateGameStatus(saved.gameState);
      set({
        gameState: saved.gameState,
        history: saved.history?.length
          ? saved.history
          : [{ ...saved.gameState, lastMove: saved.lastMove || null, fen: boardToFen(saved.gameState) }],
        viewIndex: null,
        notation: saved.notation || [],
        selectedSquare: null,
        legalMoves: [],
        lastMove: saved.lastMove || null,
        pendingPromotion: null,
        gameStatus: status,
        drawOfferedBy: null,
        roomId: saved.roomId || null,
        playerColor: saved.playerColor || 'white',
        isResultSaved: false,
      });
    },

    selectSquare: (row, col) => {
      const { gameState, selectedSquare, legalMoves, playerColor, viewIndex, gameStatus } = get();
      if (viewIndex !== null || gameStatus.isGameOver) return null;
      if (gameState.turn !== playerColor) return null;

      // If clicking a legal destination from already-selected square, trigger move attempt
      if (selectedSquare) {
        const target = legalMoves.find((m) => m.toRow === row && m.toCol === col);
        if (target) {
          if (target.isPromotion) {
            set({
              pendingPromotion: {
                fromRow: selectedSquare.row,
                fromCol: selectedSquare.col,
                toRow: row,
                toCol: col,
              },
              selectedSquare: null,
              legalMoves: [],
            });
            return { needsPromotion: true };
          }
          return get().executeLocalMove(selectedSquare.row, selectedSquare.col, row, col);
        }
      }

      const piece = gameState.board[row]?.[col];
      if (piece && piece.color === playerColor && gameState.turn === playerColor) {
        const moves = getLegalMovesForSquare(gameState, row, col);
        set({ selectedSquare: { row, col }, legalMoves: moves });
      } else {
        set({ selectedSquare: null, legalMoves: [] });
      }
      return null;
    },

    attemptDropMove: (fromRow, fromCol, toRow, toCol) => {
      const { gameState, playerColor, viewIndex, gameStatus } = get();
      if (viewIndex !== null || gameStatus.isGameOver) return null;
      if (gameState.turn !== playerColor) return null;

      const legal = getLegalMovesForSquare(gameState, fromRow, fromCol);
      const target = legal.find((m) => m.toRow === toRow && m.toCol === toCol);
      if (!target) {
        set({ selectedSquare: null, legalMoves: [] });
        return null;
      }

      if (target.isPromotion) {
        set({
          pendingPromotion: { fromRow, fromCol, toRow, toCol },
          selectedSquare: null,
          legalMoves: [],
        });
        return { needsPromotion: true };
      }

      return get().executeLocalMove(fromRow, fromCol, toRow, toCol);
    },

    executeLocalMove: (fromRow, fromCol, toRow, toCol, promotionType = 'q', soundEnabled = true) => {
      const { gameState, history, notation, roomId, playerColor } = get();
      const result = makeChessMove(gameState, fromRow, fromCol, toRow, toCol, promotionType);
      if (!result.valid) return null;

      const lastMove = {
        fromRow,
        fromCol,
        toRow,
        toCol,
        from: result.moveMeta.from,
        to: result.moveMeta.to,
      };

      const nextHistory = [
        ...history,
        {
          ...result.nextState,
          lastMove,
          fen: boardToFen(result.nextState),
        },
      ];
      const nextNotation = [...notation, result.moveMeta.san];

      set({
        gameState: result.nextState,
        history: nextHistory,
        viewIndex: null,
        notation: nextNotation,
        selectedSquare: null,
        legalMoves: [],
        lastMove,
        pendingPromotion: null,
        gameStatus: result.status,
        drawOfferedBy: null,
      });

      if (result.status.isGameOver) playChessSound('gameEnd', soundEnabled);
      else if (result.status.inCheck) playChessSound('check', soundEnabled);
      else if (result.moveMeta.isCastle) playChessSound('castle', soundEnabled);
      else if (result.moveMeta.isCapture) playChessSound('capture', soundEnabled);
      else playChessSound('move', soundEnabled);

      if (roomId) {
        saveLocalRecovery({
          roomId,
          playerColor,
          gameState: result.nextState,
          history: nextHistory,
          notation: nextNotation,
          lastMove,
        });
      }

      return result;
    },

    cancelPromotion: () => set({ pendingPromotion: null }),

    applyRemoteMove: (payload, soundEnabled = true) => {
      const { gameState, history, notation, roomId, playerColor } = get();
      if (!payload) return;

      // Prefer applying via coordinates if present so state stays canonical
      if (
        payload.fromRow !== undefined &&
        payload.fromCol !== undefined &&
        payload.toRow !== undefined &&
        payload.toCol !== undefined
      ) {
        const result = makeChessMove(
          gameState,
          payload.fromRow,
          payload.fromCol,
          payload.toRow,
          payload.toCol,
          payload.promotion || 'q'
        );
        if (result.valid) {
          const lastMove = {
            fromRow: payload.fromRow,
            fromCol: payload.fromCol,
            toRow: payload.toRow,
            toCol: payload.toCol,
            from: result.moveMeta.from,
            to: result.moveMeta.to,
          };
          const nextHistory = [
            ...history,
            { ...result.nextState, lastMove, fen: boardToFen(result.nextState) },
          ];
          const nextNotation = [...notation, result.moveMeta.san];

          set({
            gameState: result.nextState,
            history: nextHistory,
            viewIndex: null,
            notation: nextNotation,
            selectedSquare: null,
            legalMoves: [],
            lastMove,
            gameStatus: result.status,
            drawOfferedBy: null,
          });

          if (result.status.isGameOver) playChessSound('gameEnd', soundEnabled);
          else if (result.status.inCheck) playChessSound('check', soundEnabled);
          else if (result.moveMeta.isCastle) playChessSound('castle', soundEnabled);
          else if (result.moveMeta.isCapture) playChessSound('capture', soundEnabled);
          else playChessSound('move', soundEnabled);

          if (roomId) {
            saveLocalRecovery({
              roomId,
              playerColor,
              gameState: result.nextState,
              history: nextHistory,
              notation: nextNotation,
              lastMove,
            });
          }
          return;
        }
      }

      // Fallback: apply board/turn/notation directly
      if (payload.board) {
        const nextState = {
          ...gameState,
          board: payload.board,
          turn: payload.turn || (gameState.turn === 'white' ? 'black' : 'white'),
        };
        const status = evaluateGameStatus(nextState);
        const nextHistory = [
          ...history,
          { ...nextState, lastMove: payload.lastMove || null, fen: boardToFen(nextState) },
        ];
        set({
          gameState: nextState,
          history: nextHistory,
          notation: payload.notation || notation,
          lastMove: payload.lastMove || null,
          gameStatus: status,
          viewIndex: null,
        });
      }
    },

    setViewIndex: (index) => {
      const { history } = get();
      if (index === null || index >= history.length - 1) {
        set({ viewIndex: null });
      } else if (index >= 0) {
        set({ viewIndex: index, selectedSquare: null, legalMoves: [] });
      }
    },

    setDrawOfferedBy: (who) => set({ drawOfferedBy: who }),

    markGameOver: ({ status, winner }) =>
      set({
        gameStatus: { isGameOver: true, status, winner, inCheck: false },
        drawOfferedBy: null,
      }),

    markResultSaved: () => set({ isResultSaved: true }),
  };
});
