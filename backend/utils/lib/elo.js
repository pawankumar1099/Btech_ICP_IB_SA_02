export function calculateEloRatings(whiteElo, blackElo, outcome, kFactor = 32) {
  const expectedWhite = 1 / (1 + Math.pow(10, (blackElo - whiteElo) / 400));
  const expectedBlack = 1 - expectedWhite;

  let scoreWhite = 0.5;
  let scoreBlack = 0.5;
  if (outcome === 'white') {
    scoreWhite = 1;
    scoreBlack = 0;
  } else if (outcome === 'black') {
    scoreWhite = 0;
    scoreBlack = 1;
  }

  const whiteAfter = Math.max(100, Math.round(whiteElo + kFactor * (scoreWhite - expectedWhite)));
  const blackAfter = Math.max(100, Math.round(blackElo + kFactor * (scoreBlack - expectedBlack)));

  return {
    whiteRatingBefore: whiteElo,
    whiteRatingAfter: whiteAfter,
    blackRatingBefore: blackElo,
    blackRatingAfter: blackAfter,
  };
}
