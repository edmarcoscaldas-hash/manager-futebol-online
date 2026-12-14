// Regras de avanço de rodadas compartilhadas pela interface e pelos testes.
// O banco considera uma partida encerrada somente quando status = 'finished'.
export function getFirstUnresolvedRound(matches = []) {
  // Partidas canceladas também encerram a participação na rodada; não podem
  // bloquear o calendário indefinidamente.
  const rounds = matches
    .filter(match => match && !['finished', 'cancelled'].includes(match.status))
    .filter(match => match.round_number !== null && match.round_number !== undefined && match.round_number !== '')
    .map(match => Number(match.round_number))
    .filter(round => Number.isFinite(round) && round > 0);

  return rounds.length ? Math.min(...rounds) : null;
}

export function validateRoundSimulation(matches = [], requestedRound) {
  const firstUnresolvedRound = getFirstUnresolvedRound(matches);
  const round = Number(requestedRound);

  if (firstUnresolvedRound === null) {
    return { allowed: false, firstUnresolvedRound: null, message: 'Não há partidas pendentes neste campeonato.' };
  }

  if (!Number.isFinite(round)) {
    return { allowed: false, firstUnresolvedRound, message: 'Não foi possível identificar a rodada solicitada.' };
  }

  if (round !== firstUnresolvedRound) {
    return {
      allowed: false,
      firstUnresolvedRound,
      message: 'Conclua primeiro todas as partidas da rodada ' + firstUnresolvedRound + ' antes de avançar para a rodada ' + round + '.'
    };
  }

  const hasLiveMatch = matches.some(match =>
    Number(match?.round_number) === firstUnresolvedRound && match.status === 'live'
  );

  if (hasLiveMatch) {
    return {
      allowed: false,
      firstUnresolvedRound,
      message: 'Existe uma partida em andamento na rodada ' + firstUnresolvedRound + '. Retome e finalize essa partida antes de simular outra.'
    };
  }

  return { allowed: true, firstUnresolvedRound, message: '' };
}
