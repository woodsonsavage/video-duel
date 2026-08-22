// Standard Elo rating math, same idea used for chess rankings —
// it's what quietly turns a pile of "this vs that" votes into a
// stable, fair, all-time ranked list.
const ELO_K = 32;
const ELO_START = 1200;

function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

// Returns [newWinnerRating, newLoserRating]
function updateElo(winnerRating, loserRating, k = ELO_K) {
  const expWinner = expectedScore(winnerRating, loserRating);
  const expLoser = expectedScore(loserRating, winnerRating);
  const newWinner = winnerRating + k * (1 - expWinner);
  const newLoser = loserRating + k * (0 - expLoser);
  return [Math.round(newWinner * 100) / 100, Math.round(newLoser * 100) / 100];
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { expectedScore, updateElo, ELO_K, ELO_START };
}
