import test from 'node:test';
import assert from 'node:assert/strict';
import { getFirstUnresolvedRound, validateRoundSimulation } from './leagueRoundRules.js';

test('identifica a menor rodada ainda não finalizada', () => {
  const matches = [
    { round_number: 3, status: 'scheduled' },
    { round_number: 1, status: 'finished' },
    { round_number: 2, status: 'scheduled' }
  ];
  assert.equal(getFirstUnresolvedRound(matches), 2);
});

test('bloqueia uma rodada futura enquanto a anterior está pendente', () => {
  const result = validateRoundSimulation([
    { round_number: 1, status: 'scheduled' },
    { round_number: 2, status: 'scheduled' }
  ], 2);
  assert.equal(result.allowed, false);
  assert.equal(result.firstUnresolvedRound, 1);
  assert.match(result.message, /rodada 1/);
});

test('permite avançar depois que todas as partidas anteriores terminaram', () => {
  const result = validateRoundSimulation([
    { round_number: 1, status: 'finished' },
    { round_number: 1, status: 'finished' },
    { round_number: 2, status: 'scheduled' }
  ], 2);
  assert.equal(result.allowed, true);
});

test('não permite simular outra partida enquanto há jogo ao vivo na mesma rodada', () => {
  const result = validateRoundSimulation([
    { round_number: 4, status: 'live' },
    { round_number: 4, status: 'scheduled' },
    { round_number: 5, status: 'scheduled' }
  ], 4);
  assert.equal(result.allowed, false);
  assert.match(result.message, /em andamento/);
});

test('bloqueia rodada seguinte enquanto a partida anterior continua ao vivo', () => {
  const result = validateRoundSimulation([
    { round_number: 4, status: 'live' },
    { round_number: 5, status: 'scheduled' }
  ], 5);
  assert.equal(result.allowed, false);
  assert.equal(result.firstUnresolvedRound, 4);
});

test('aceita números de rodada recebidos como texto', () => {
  const result = validateRoundSimulation([
    { round_number: '1', status: 'finished' },
    { round_number: '2', status: 'scheduled' }
  ], '2');
  assert.equal(result.allowed, true);
});

test('retorna bloqueio quando não há partidas em aberto', () => {
  const result = validateRoundSimulation([{ round_number: 1, status: 'finished' }], 1);
  assert.equal(result.allowed, false);
  assert.match(result.message, /Não há partidas pendentes/);
});

test('partidas canceladas não bloqueiam a próxima rodada', () => {
  const matches = [
    { round_number: 1, status: 'cancelled' },
    { round_number: 2, status: 'scheduled' }
  ];
  assert.equal(getFirstUnresolvedRound(matches), 2);
  assert.equal(validateRoundSimulation(matches, 2).allowed, true);
});

test('ignora partidas sem número de rodada válido', () => {
  const matches = [
    { round_number: null, status: 'scheduled' },
    { round_number: '', status: 'scheduled' },
    { round_number: 3, status: 'scheduled' }
  ];
  assert.equal(getFirstUnresolvedRound(matches), 3);
});

test('considera campeonato encerrado quando só restam partidas finalizadas ou canceladas', () => {
  const matches = [
    { round_number: 1, status: 'finished' },
    { round_number: 2, status: 'cancelled' }
  ];
  const result = validateRoundSimulation(matches, 3);
  assert.equal(result.allowed, false);
  assert.equal(result.firstUnresolvedRound, null);
});
