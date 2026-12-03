import { useDrag, useDrop } from 'react-dnd';
import { FILES, findKing, isKingInCheck } from '@/utils/chessLogic';
import { ChessPieceSvg } from './ChessPieces';
import { useSettingStore } from '@/store/settingStore';

const PIECE_DND_TYPE = 'CHESS_PIECE';

function DraggablePiece({ piece, row, col, canDrag, pieceType }) {
  const [{ isDragging }, dragRef] = useDrag(
    () => ({
      type: PIECE_DND_TYPE,
      item: { fromRow: row, fromCol: col },
      canDrag: () => canDrag,
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [row, col, canDrag]
  );

  return (
    <div
      ref={dragRef}
      className={`w-full h-full flex items-center justify-center ${
        canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      } ${isDragging ? 'opacity-40' : 'opacity-100'}`}
    >
      <ChessPieceSvg type={piece.type} color={piece.color} pieceType={pieceType} />
    </div>
  );
}

function BoardSquare({
  row,
  col,
  piece,
  isLight,
  lightColor,
  darkColor,
  isSelected,
  isLastMove,
  isLegalTarget,
  isCaptureTarget,
  isKingCheck,
  canDrag,
  pieceType,
  showRankLabel,
  showFileLabel,
  onSquareClick,
  onDropPiece,
}) {
  const [{ isOver }, dropRef] = useDrop(
    () => ({
      accept: PIECE_DND_TYPE,
      drop: (item) => {
        if (item.fromRow !== row || item.fromCol !== col) {
          onDropPiece(item.fromRow, item.fromCol, row, col);
        }
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
    }),
    [row, col, onDropPiece]
  );

  let bg = isLight ? lightColor : darkColor;
  if (isSelected) bg = '#baca44';
  else if (isLastMove) bg = isLight ? '#f6f669' : '#baca2b';

  return (
    <button
      type="button"
      ref={dropRef}
      onClick={() => onSquareClick(row, col)}
      aria-label={`Square ${FILES[col]}${8 - row}`}
      className={`relative aspect-square w-full flex items-center justify-center select-none focus:outline-none focus:ring-2 focus:ring-[#81b64c] focus:ring-inset transition-colors ${
        isOver && isLegalTarget ? 'ring-2 ring-inset ring-white/80' : ''
      }`}
      style={{
        backgroundColor: bg,
        boxShadow: isKingCheck ? 'inset 0 0 18px rgba(220, 38, 38, 0.95)' : undefined,
      }}
    >
      {/* Coordinate labels */}
      {showRankLabel && (
        <span
          className="absolute top-0.5 left-1 text-[10px] font-bold leading-none pointer-events-none"
          style={{ color: isLight ? darkColor : lightColor }}
        >
          {8 - row}
        </span>
      )}
      {showFileLabel && (
        <span
          className="absolute bottom-0.5 right-1 text-[10px] font-bold leading-none pointer-events-none"
          style={{ color: isLight ? darkColor : lightColor }}
        >
          {FILES[col]}
        </span>
      )}

      {/* Legal destination indicator */}
      {isLegalTarget && !isCaptureTarget && (
        <span className="w-3.5 h-3.5 rounded-full bg-black/20 pointer-events-none z-10" />
      )}
      {isLegalTarget && isCaptureTarget && (
        <span className="absolute inset-1 rounded-full border-[4px] border-black/25 pointer-events-none z-10" />
      )}

      {/* Piece */}
      {piece && (
        <DraggablePiece
          piece={piece}
          row={row}
          col={col}
          canDrag={canDrag}
          pieceType={pieceType}
        />
      )}
    </button>
  );
}

export default function ChessBoard({
  gameState,
  playerColor = 'white',
  selectedSquare = null,
  legalMoves = [],
  lastMove = null,
  pendingPromotion = null,
  interactive = true,
  onSquareClick,
  onDropPiece,
  onSelectPromotion,
  onCancelPromotion,
}) {
  const settings = useSettingStore((s) => s.settings);
  const lightColor = settings?.lightSquareColor || '#eeeed2';
  const darkColor = settings?.darkSquareColor || '#769656';
  const pieceType = settings?.pieceType || 'classic';

  const rowOrder = playerColor === 'black' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = playerColor === 'black' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const turnColor = gameState.turn;
  const inCheck = isKingInCheck(gameState.board, turnColor);
  const checkedKing = inCheck ? findKing(gameState.board, turnColor) : null;

  return (
    <div className="relative w-full max-w-[560px] aspect-square rounded-md overflow-hidden border-2 border-[#312e2b] shadow-2xl mx-auto">
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {rowOrder.map((row, rIdx) =>
          colOrder.map((col, cIdx) => {
            const piece = gameState.board[row]?.[col] || null;
            const isLight = (row + col) % 2 === 0;
            const isSelected = selectedSquare?.row === row && selectedSquare?.col === col;
            const isLast =
              (lastMove?.fromRow === row && lastMove?.fromCol === col) ||
              (lastMove?.toRow === row && lastMove?.toCol === col);
            const matchingLegal = legalMoves.find((m) => m.toRow === row && m.toCol === col);
            const isKingCheck = checkedKing?.row === row && checkedKing?.col === col;
            const canDrag =
              interactive && Boolean(piece) && piece.color === playerColor && gameState.turn === playerColor;

            return (
              <BoardSquare
                key={`${row}-${col}`}
                row={row}
                col={col}
                piece={piece}
                isLight={isLight}
                lightColor={lightColor}
                darkColor={darkColor}
                isSelected={isSelected}
                isLastMove={isLast}
                isLegalTarget={Boolean(matchingLegal)}
                isCaptureTarget={Boolean(matchingLegal?.isCapture)}
                isKingCheck={isKingCheck}
                canDrag={canDrag}
                pieceType={pieceType}
                showRankLabel={cIdx === 0}
                showFileLabel={rIdx === 7}
                onSquareClick={onSquareClick || (() => {})}
                onDropPiece={onDropPiece || (() => {})}
              />
            );
          })
        )}
      </div>

      {/* Promotion Picker Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-30 p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-xl p-5 shadow-2xl max-w-xs w-full text-center">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#bababa] mb-3">
              Promote Pawn
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {['q', 'r', 'b', 'n'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectPromotion?.(p)}
                  className="aspect-square rounded-lg bg-[#211f1c] hover:bg-[#81b64c]/25 border border-[#3d3a35] flex items-center justify-center transition"
                  aria-label={`Promote to ${p}`}
                >
                  <ChessPieceSvg type={p} color={playerColor} pieceType={pieceType} className="w-10 h-10" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCancelPromotion}
              className="mt-3 text-xs text-[#bababa] hover:text-white underline"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
