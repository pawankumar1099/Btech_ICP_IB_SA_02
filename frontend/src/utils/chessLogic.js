export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function createInitialCastlingRights() {
  return {
    white: { kingSide: true, queenSide: true },
    black: { kingSide: true, queenSide: true },
  };
}

export function createInitialBoard() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRank[col], color: 'black' };
    board[1][col] = { type: 'p', color: 'black' };
    board[6][col] = { type: 'p', color: 'white' };
    board[7][col] = { type: backRank[col], color: 'white' };
  }
  return board;
}

export function createInitialGameState() {
  return {
    board: createInitialBoard(),
    turn: 'white',
    castlingRights: createInitialCastlingRights(),
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
  };
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function cloneCastlingRights(rights) {
  if (!rights) return createInitialCastlingRights();
  return {
    white: { ...rights.white },
    black: { ...rights.black },
  };
}

export function coordsToSquare(row, col) {
  return `${FILES[col]}${8 - row}`;
}

export function squareToCoords(square) {
  const col = FILES.indexOf(square[0]);
  const row = 8 - Number(square[1]);
  return { row, col };
}

export function isInsideBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function opponentColor(color) {
  return color === 'white' ? 'black' : 'white';
}

export function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === 'k' && piece.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(board, targetRow, targetCol, byColor) {
  // Pawn attacks
  const pawnSourceRow = byColor === 'white' ? targetRow + 1 : targetRow - 1;
  if (isInsideBoard(pawnSourceRow, targetCol - 1)) {
    const p = board[pawnSourceRow][targetCol - 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }
  if (isInsideBoard(pawnSourceRow, targetCol + 1)) {
    const p = board[pawnSourceRow][targetCol + 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = targetRow + dr;
      const c = targetCol + dc;
      if (isInsideBoard(r, c)) {
        const p = board[r][c];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal rays (rook / queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal rays (bishop / queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.row, king.col, opponentColor(color));
}

function getPseudoLegalMoves(state, row, col) {
  const { board, castlingRights = createInitialCastlingRights(), enPassantTarget } = state;
  const piece = board[row]?.[col];
  if (!piece) return [];

  const moves = [];
  const { type, color } = piece;
  const opp = opponentColor(color);

  if (type === 'p') {
    const dir = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;
    const promoRow = color === 'white' ? 0 : 7;

    // 1 step forward
    const r1 = row + dir;
    if (isInsideBoard(r1, col) && !board[r1][col]) {
      moves.push({ toRow: r1, toCol: col, isPromotion: r1 === promoRow });
      // 2 steps from start
      const r2 = row + dir * 2;
      if (row === startRow && isInsideBoard(r2, col) && !board[r2][col]) {
        moves.push({ toRow: r2, toCol: col, isDoublePush: true });
      }
    }

    // Diagonal captures + en passant
    for (const dc of [-1, 1]) {
      const nc = col + dc;
      if (!isInsideBoard(r1, nc)) continue;
      const target = board[r1][nc];
      if (target && target.color === opp) {
        moves.push({ toRow: r1, toCol: nc, isCapture: true, isPromotion: r1 === promoRow });
      } else if (enPassantTarget && enPassantTarget.row === r1 && enPassantTarget.col === nc) {
        moves.push({ toRow: r1, toCol: nc, isCapture: true, isEnPassant: true });
      }
    }
  } else if (type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const r = row + dr;
      const c = col + dc;
      if (!isInsideBoard(r, c)) continue;
      const target = board[r][c];
      if (!target || target.color === opp) {
        moves.push({ toRow: r, toCol: c, isCapture: Boolean(target) });
      }
    }
  } else if (type === 'b' || type === 'r' || type === 'q') {
    const dirs = [];
    if (type === 'b' || type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    if (type === 'r' || type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);

    for (const [dr, dc] of dirs) {
      let r = row + dr;
      let c = col + dc;
      while (isInsideBoard(r, c)) {
        const target = board[r][c];
        if (!target) {
          moves.push({ toRow: r, toCol: c });
        } else {
          if (target.color === opp) {
            moves.push({ toRow: r, toCol: c, isCapture: true });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (!isInsideBoard(r, c)) continue;
        const target = board[r][c];
        if (!target || target.color === opp) {
          moves.push({ toRow: r, toCol: c, isCapture: Boolean(target) });
        }
      }
    }

    // Castling
    const homeRow = color === 'white' ? 7 : 0;
    const rights = castlingRights[color];
    if (row === homeRow && col === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
      if (
        rights?.kingSide &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === color &&
        !isSquareAttacked(board, homeRow, 5, opp) &&
        !isSquareAttacked(board, homeRow, 6, opp)
      ) {
        moves.push({ toRow: homeRow, toCol: 6, isCastle: 'kingSide' });
      }
      if (
        rights?.queenSide &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === color &&
        !isSquareAttacked(board, homeRow, 3, opp) &&
        !isSquareAttacked(board, homeRow, 2, opp)
      ) {
        moves.push({ toRow: homeRow, toCol: 2, isCastle: 'queenSide' });
      }
    }
  }

  return moves;
}

function applyRawMove(state, fromRow, fromCol, move, promotionType = 'q') {
  const nextBoard = cloneBoard(state.board);
  const nextCastling = cloneCastlingRights(state.castlingRights);
  const piece = nextBoard[fromRow][fromCol];
  const color = piece.color;
  const opp = opponentColor(color);
  const capturedPiece = move.isEnPassant
    ? nextBoard[fromRow][move.toCol]
    : nextBoard[move.toRow][move.toCol];

  nextBoard[fromRow][fromCol] = null;

  if (move.isEnPassant) {
    nextBoard[fromRow][move.toCol] = null;
  }

  if (move.isCastle === 'kingSide') {
    nextBoard[fromRow][5] = nextBoard[fromRow][7];
    nextBoard[fromRow][7] = null;
  } else if (move.isCastle === 'queenSide') {
    nextBoard[fromRow][3] = nextBoard[fromRow][0];
    nextBoard[fromRow][0] = null;
  }

  nextBoard[move.toRow][move.toCol] = {
    type: move.isPromotion ? promotionType : piece.type,
    color,
  };

  // Update castling rights
  if (piece.type === 'k') {
    nextCastling[color].kingSide = false;
    nextCastling[color].queenSide = false;
  } else if (piece.type === 'r') {
    const homeRow = color === 'white' ? 7 : 0;
    if (fromRow === homeRow && fromCol === 0) nextCastling[color].queenSide = false;
    if (fromRow === homeRow && fromCol === 7) nextCastling[color].kingSide = false;
  }

  if (capturedPiece?.type === 'r') {
    const oppHome = opp === 'white' ? 7 : 0;
    if (move.toRow === oppHome && move.toCol === 0) nextCastling[opp].queenSide = false;
    if (move.toRow === oppHome && move.toCol === 7) nextCastling[opp].kingSide = false;
  }

  const nextEnPassant = move.isDoublePush
    ? { row: (fromRow + move.toRow) / 2, col: fromCol }
    : null;

  return {
    board: nextBoard,
    turn: opp,
    castlingRights: nextCastling,
    enPassantTarget: nextEnPassant,
    halfMoveClock: piece.type === 'p' || capturedPiece ? 0 : (state.halfMoveClock || 0) + 1,
    fullMoveNumber: color === 'black' ? (state.fullMoveNumber || 1) + 1 : state.fullMoveNumber || 1,
    capturedPiece,
  };
}

export function getLegalMovesForSquare(state, row, col) {
  const piece = state.board[row]?.[col];
  if (!piece || piece.color !== state.turn) return [];

  const pseudo = getPseudoLegalMoves(state, row, col);
  return pseudo.filter((move) => {
    const simulated = applyRawMove(state, row, col, move);
    return !isKingInCheck(simulated.board, piece.color);
  });
}

export function getAllLegalMoves(state, color = state.turn) {
  const tempState = { ...state, turn: color };
  const all = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = tempState.board[r][c];
      if (piece && piece.color === color) {
        const legal = getLegalMovesForSquare(tempState, r, c);
        for (const m of legal) {
          all.push({ fromRow: r, fromCol: c, ...m });
        }
      }
    }
  }
  return all;
}

export function evaluateGameStatus(state) {
  const legal = getAllLegalMoves(state, state.turn);
  const inCheck = isKingInCheck(state.board, state.turn);

  if (legal.length === 0) {
    if (inCheck) {
      return {
        isGameOver: true,
        status: 'checkmate',
        winner: opponentColor(state.turn),
        inCheck: true,
      };
    }
    return {
      isGameOver: true,
      status: 'stalemate',
      winner: 'draw',
      inCheck: false,
    };
  }

  if (isInsufficientMaterial(state.board)) {
    return {
      isGameOver: true,
      status: 'draw',
      winner: 'draw',
      inCheck,
    };
  }

  return {
    isGameOver: false,
    status: inCheck ? 'check' : 'active',
    winner: null,
    inCheck,
  };
}

export function isInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') pieces.push({ ...p, r, c });
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  if (
    pieces.length === 2 &&
    pieces[0].type === 'b' &&
    pieces[1].type === 'b' &&
    (pieces[0].r + pieces[0].c) % 2 === (pieces[1].r + pieces[1].c) % 2
  ) {
    return true;
  }
  return false;
}

function buildSan(state, fromRow, fromCol, move, nextState, promotionType) {
  if (move.isCastle === 'kingSide') {
    const status = evaluateGameStatus(nextState);
    return status.status === 'checkmate' ? 'O-O#' : status.inCheck ? 'O-O+' : 'O-O';
  }
  if (move.isCastle === 'queenSide') {
    const status = evaluateGameStatus(nextState);
    return status.status === 'checkmate' ? 'O-O-O#' : status.inCheck ? 'O-O-O+' : 'O-O-O';
  }

  const piece = state.board[fromRow][fromCol];
  const destSquare = coordsToSquare(move.toRow, move.toCol);
  let san = '';

  if (piece.type === 'p') {
    if (move.isCapture) {
      san += `${FILES[fromCol]}x`;
    }
    san += destSquare;
    if (move.isPromotion) {
      san += `=${promotionType.toUpperCase()}`;
    }
  } else {
    san += piece.type.toUpperCase();
    // Disambiguation if another identical piece can move to same square
    const sameTypeMoves = getAllLegalMoves(state, piece.color).filter(
      (m) =>
        (m.fromRow !== fromRow || m.fromCol !== fromCol) &&
        state.board[m.fromRow][m.fromCol]?.type === piece.type &&
        m.toRow === move.toRow &&
        m.toCol === move.toCol
    );
    if (sameTypeMoves.length > 0) {
      const sameCol = sameTypeMoves.some((m) => m.fromCol === fromCol);
      const sameRow = sameTypeMoves.some((m) => m.fromRow === fromRow);
      if (!sameCol) san += FILES[fromCol];
      else if (!sameRow) san += String(8 - fromRow);
      else san += coordsToSquare(fromRow, fromCol);
    }
    if (move.isCapture) san += 'x';
    san += destSquare;
  }

  const nextStatus = evaluateGameStatus(nextState);
  if (nextStatus.status === 'checkmate') san += '#';
  else if (nextStatus.inCheck) san += '+';

  return san;
}

export function makeChessMove(state, fromRow, fromCol, toRow, toCol, promotionType = 'q') {
  const legalMoves = getLegalMovesForSquare(state, fromRow, fromCol);
  const matchingMove = legalMoves.find((m) => m.toRow === toRow && m.toCol === toCol);
  if (!matchingMove) {
    return { valid: false, reason: 'ILLEGAL_MOVE' };
  }

  const nextState = applyRawMove(state, fromRow, fromCol, matchingMove, promotionType);
  const san = buildSan(state, fromRow, fromCol, matchingMove, nextState, promotionType);
  const status = evaluateGameStatus(nextState);

  return {
    valid: true,
    nextState: {
      board: nextState.board,
      turn: nextState.turn,
      castlingRights: nextState.castlingRights,
      enPassantTarget: nextState.enPassantTarget,
      halfMoveClock: nextState.halfMoveClock,
      fullMoveNumber: nextState.fullMoveNumber,
    },
    moveMeta: {
      from: coordsToSquare(fromRow, fromCol),
      to: coordsToSquare(toRow, toCol),
      fromRow,
      fromCol,
      toRow,
      toCol,
      san,
      isCapture: Boolean(matchingMove.isCapture),
      isCastle: matchingMove.isCastle || null,
      isPromotion: Boolean(matchingMove.isPromotion),
      promotion: matchingMove.isPromotion ? promotionType : null,
    },
    status,
  };
}

export function boardToFen(state) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let rowStr = '';
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          rowStr += empty;
          empty = 0;
        }
        rowStr += p.color === 'white' ? p.type.toUpperCase() : p.type.toLowerCase();
      }
    }
    if (empty > 0) rowStr += empty;
    rows.push(rowStr);
  }

  const turnChar = state.turn === 'white' ? 'w' : 'b';
  const cr = state.castlingRights || createInitialCastlingRights();
  let castling = '';
  if (cr.white?.kingSide) castling += 'K';
  if (cr.white?.queenSide) castling += 'Q';
  if (cr.black?.kingSide) castling += 'k';
  if (cr.black?.queenSide) castling += 'q';
  if (!castling) castling = '-';

  const ep = state.enPassantTarget
    ? coordsToSquare(state.enPassantTarget.row, state.enPassantTarget.col)
    : '-';

  return `${rows.join('/')} ${turnChar} ${castling} ${ep} ${state.halfMoveClock || 0} ${
    state.fullMoveNumber || 1
  }`;
}

export function getCapturedPieces(board) {
  const initialCounts = {
    white: { q: 1, r: 2, b: 2, n: 2, p: 8 },
    black: { q: 1, r: 2, b: 2, n: 2, p: 8 },
  };
  const currentCounts = {
    white: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    black: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') {
        currentCounts[p.color][p.type] += 1;
      }
    }
  }

  const capturedByWhite = [];
  const capturedByBlack = [];
  const values = { q: 9, r: 5, b: 3, n: 3, p: 1 };
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const type of ['q', 'r', 'b', 'n', 'p']) {
    whiteMaterial += currentCounts.white[type] * values[type];
    blackMaterial += currentCounts.black[type] * values[type];

    const blackMissing = Math.max(0, initialCounts.black[type] - currentCounts.black[type]);
    for (let i = 0; i < blackMissing; i++) capturedByWhite.push({ type, color: 'black' });

    const whiteMissing = Math.max(0, initialCounts.white[type] - currentCounts.white[type]);
    for (let i = 0; i < whiteMissing; i++) capturedByBlack.push({ type, color: 'white' });
  }

  return {
    capturedByWhite,
    capturedByBlack,
    advantage: whiteMaterial - blackMaterial,
  };
}
