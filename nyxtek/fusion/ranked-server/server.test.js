import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
    createRankedServer,
    createRankedService,
    getRewardForRank,
    getWeekId
} from './server.js';

const card = () => ({
    id: randomUUID(),
    name: 'aqua',
    level: 1,
    experience: 0,
    enhancement: 0
});

function setup(initialDate = '2026-12-14T00:00:00.000Z') {
    let timestamp = Date.parse(initialDate);
    const service = createRankedService({ now: () => timestamp, persist: false });
    const createPlayer = (name, level = 10, deck = [card()]) => {
        const session = service.createSession({
            name,
            level,
            type: 'water',
            deck
        });
        const stored = Object.values(service._state.store.players).find(entry => entry.name === name);
        return { player: stored, token: session.token };
    };
    return {
        service,
        createPlayer,
        setTime(value) { timestamp = Date.parse(value); }
    };
}

function queueMatch(setupContext, first, second) {
    const { service } = setupContext;
    service.enqueue(first.player);
    const matched = service.enqueue(second.player);
    assert.equal(matched.status, 'matched');
    const matchId = matched.match.id;
    const firstView = service.getMatch(first.player, matchId);
    const secondView = service.getMatch(second.player, matchId);
    assert.equal(firstView.status, 'active');
    assert.equal(secondView.status, 'active');
    assert.notEqual(matched.match.seat, undefined);
    assert.ok(Number.isSafeInteger(matched.match.seed));
    return { matchId, firstView, secondView };
}

test('HTTP server serves API routes under the configured game path', async t => {
    const { server } = createRankedServer({
        persist: false,
        basePath: '/nyxtek/fusion/'
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
    }));

    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const health = await fetch(`${baseUrl}/nyxtek/fusion/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const session = await fetch(`${baseUrl}/nyxtek/fusion/api/session`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
            name: 'Online',
            level: 1,
            type: 'water',
            deck: [card()]
        })
    });
    assert.equal(session.status, 200);
    const sessionResult = await session.json();
    const onlineLeaderboard = await fetch(`${baseUrl}/nyxtek/fusion/api/leaderboard`);
    assert.deepEqual((await onlineLeaderboard.json()).onlinePlayers, [{
        name: 'Online',
        level: 1,
        type: 'water',
        rating: 1000
    }]);

    const wrongPath = await fetch(`${baseUrl}/api/health`);
    assert.equal(wrongPath.status, 404);

    const deletion = await fetch(`${baseUrl}/nyxtek/fusion/api/session`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${sessionResult.token}` }
    });
    assert.equal(deletion.status, 200);
    assert.deepEqual(await deletion.json(), { deleted: true });
    const repeatedDeletion = await fetch(`${baseUrl}/nyxtek/fusion/api/session`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${sessionResult.token}` }
    });
    assert.equal(repeatedDeletion.status, 200);
    assert.deepEqual(await repeatedDeletion.json(), { deleted: false });
    const emptyLeaderboard = await fetch(`${baseUrl}/nyxtek/fusion/api/leaderboard`);
    assert.deepEqual((await emptyLeaderboard.json()).rows, []);
});

test('deleting a ranked player removes its standing, cancels its queue, and forfeits active matches', () => {
    const context = setup();
    const queued = context.createPlayer('Queued');
    assert.equal(context.service.enqueue(queued.player).status, 'waiting');
    assert.equal(context.service.deletePlayer(queued.token), true);
    assert.equal(context.service._state.queue.length, 0);
    assert.equal(context.service.leaderboard().rows.length, 0);
    assert.throws(() => context.service.authenticate(queued.token), /token is invalid/);
    assert.equal(context.service.deletePlayer(queued.token), false);

    const first = context.createPlayer('Resetting');
    const second = context.createPlayer('Opponent');
    const { matchId } = queueMatch(context, first, second);
    assert.equal(context.service.deletePlayer(first.token), true);

    const result = context.service.getMatch(second.player, matchId);
    assert.equal(result.status, 'complete');
    assert.equal(result.result.winner, 1);
    assert.equal(context.service.leaderboard().rows.length, 1);
    assert.equal(context.service.leaderboard().rows[0].name, 'Opponent');
    assert.equal(context.service.leaderboard().rows[0].seasonWins, 1);
});

test('matchmaking prioritizes rating, relaxes for small queues, and widens with wait time', () => {
    const context = setup();
    const a = context.createPlayer('Alpha', 10);
    const nearby = context.createPlayer('Bravo', 11);
    const farLevel = context.createPlayer('Charlie', 14);
    context.service.enqueue(a.player);
    assert.equal(context.service.enqueue(farLevel.player).status, 'waiting');
    assert.equal(context.service.enqueue(nearby.player).status, 'matched');

    const widening = setup();
    const old = widening.createPlayer('Old', 10);
    const newPlayer = widening.createPlayer('New', 14);
    widening.service.enqueue(old.player);
    assert.equal(widening.service.enqueue(newPlayer.player).status, 'waiting');
    widening.setTime('2026-12-14T00:00:30.000Z');
    assert.equal(widening.service.pollQueue(old.player).status, 'matched');

    const sparseQueue = setup();
    const lowerRated = sparseQueue.createPlayer('Lower');
    const higherRated = sparseQueue.createPlayer('Higher', 12);
    sparseQueue.service._state.store.players[higherRated.player.id].rating = 1250;
    sparseQueue.service.enqueue(lowerRated.player);
    assert.equal(sparseQueue.service.enqueue(higherRated.player).status, 'matched');

    const priority = setup();
    const levelCloser = priority.createPlayer('Level closer', 10);
    const ratingCloser = priority.createPlayer('Rating closer', 11);
    const entrant = priority.createPlayer('Entrant', 10);
    priority.service._state.store.players[levelCloser.player.id].rating = 810;
    priority.service._state.store.players[ratingCloser.player.id].rating = 1150;
    priority.service.enqueue(levelCloser.player);
    assert.equal(priority.service.enqueue(ratingCloser.player).status, 'waiting');
    const preferredMatch = priority.service.enqueue(entrant.player);
    assert.equal(preferredMatch.status, 'matched');
    assert.equal(preferredMatch.match.opponent.rating, 1150);

    const ratingContext = setup();
    const lowRated = ratingContext.createPlayer('Low');
    const highRated = ratingContext.createPlayer('High');
    ratingContext.service._state.store.players[highRated.player.id].rating = 1400;
    ratingContext.service.enqueue(lowRated.player);
    assert.equal(ratingContext.service.enqueue(highRated.player).status, 'waiting');
    ratingContext.setTime('2026-12-14T00:00:30.000Z');
    assert.equal(ratingContext.service.pollQueue(lowRated.player).status, 'matched');
});

test('ranked queue creates a same-level bot after 30 seconds and counts its result', () => {
    const context = setup();
    const player = context.createPlayer('Bot match', 37);
    context.service.enqueue(player.player);

    context.setTime('2026-12-14T00:00:29.999Z');
    assert.equal(context.service.pollQueue(player.player).status, 'waiting');

    context.setTime('2026-12-14T00:00:30.000Z');
    const matched = context.service.pollQueue(player.player);
    assert.equal(matched.status, 'matched');
    assert.equal(matched.match.isBot, true);
    assert.equal(matched.match.opponent.name, 'Ranked Bot');
    assert.equal(matched.match.opponent.level, 37);
    assert.notEqual(matched.match.opponent.deck[0].id, player.player.deck[0].id);

    const result = context.service.submitResult(
        player.player,
        matched.match.id,
        'victory'
    );
    assert.equal(result.status, 'complete');
    assert.equal(result.players.find(entry => entry.seat === matched.match.seat).ratingChange, 6);
    assert.equal(player.player.wins, 1);
    assert.equal(player.player.losses, 0);
    assert.equal(player.player.weekWins, 1);
    assert.equal(player.player.weekScore, 1.5);
    assert.equal(context.service.leaderboard().rows.length, 1);

    const defeat = setup();
    const defeatedPlayer = defeat.createPlayer('Bot loss');
    defeat.service.enqueue(defeatedPlayer.player);
    defeat.setTime('2026-12-14T00:00:30.000Z');
    const lossMatch = defeat.service.pollQueue(defeatedPlayer.player);
    const loss = defeat.service.submitResult(
        defeatedPlayer.player,
        lossMatch.match.id,
        'defeat'
    );
    assert.equal(loss.status, 'complete');
    assert.equal(defeatedPlayer.player.losses, 1);
    assert.equal(defeatedPlayer.player.weekScore, 0);

    const drawContext = setup();
    const drawingPlayer = drawContext.createPlayer('Bot draw');
    drawContext.service.enqueue(drawingPlayer.player);
    drawContext.setTime('2026-12-14T00:00:30.000Z');
    const drawMatch = drawContext.service.pollQueue(drawingPlayer.player);
    const draw = drawContext.service.submitResult(
        drawingPlayer.player,
        drawMatch.match.id,
        'draw'
    );
    assert.equal(draw.status, 'complete');
    assert.equal(drawingPlayer.player.weekScore, 0.5);
    assert.equal(drawingPlayer.player.weekWins, 0);
});

test('weekly reset awards deterministic top-25 bundles and clears weekly score', () => {
    const context = setup('2026-12-14T00:00:00.000Z');
    const first = context.createPlayer('Alpha');
    const second = context.createPlayer('Bravo');
    context.service._state.store.players[first.player.id].weekScore = 12;
    context.service._state.store.players[second.player.id].weekScore = 6;
    context.service._state.store.players[first.player.id].weekWins = 4;
    context.service._state.store.players[second.player.id].weekWins = 2;
    context.setTime('2026-12-21T00:00:00.000Z');
    const board = context.service.leaderboard(first.player);
    assert.equal(board.weekId, '2026-12-21');
    assert.equal(board.pendingRewards.length, 1);
    assert.equal(board.pendingRewards[0].rank, 1);
    assert.deepEqual(board.pendingRewards[0].bundle, getRewardForRank(1));
    assert.equal(context.service._state.store.players[first.player.id].weekScore, 0);
    assert.equal(context.service._state.store.players[first.player.id].weekWins, 0);
    assert.equal(board.rows.find(row => row.name === 'Alpha').seasonWins, 0);
    const claimed = context.service.claimRewards(first.player);
    assert.equal(claimed.claimed.length, 1);
    assert.deepEqual(claimed.claimed[0].bundle, getRewardForRank(1));
    assert.equal(context.service.leaderboard(first.player).pendingRewards.length, 0);
    assert.equal(getRewardForRank(25).coins, 2800);
    assert.equal(getWeekId(new Date('2026-12-21T00:00:00.000Z')), '2026-12-21');
});

test('season number starts at zero and increments each week', () => {
    const context = setup('2026-12-14T00:00:00.000Z');
    assert.equal(context.service.leaderboard().seasonNumber, 0);

    context.setTime('2026-12-21T00:00:00.000Z');
    assert.equal(context.service.leaderboard().seasonNumber, 1);

    context.setTime('2026-12-28T00:00:00.000Z');
    assert.equal(context.service.leaderboard().seasonNumber, 2);
});

test('online players refresh with authenticated activity and expire after inactivity', () => {
    const context = setup();
    const first = context.createPlayer('Alpha');
    context.createPlayer('Bravo');

    context.setTime('2026-12-14T00:01:00.000Z');
    context.service.authenticate(first.token);
    context.setTime('2026-12-14T00:01:30.000Z');
    assert.deepEqual(
        context.service.leaderboard().onlinePlayers.map(player => player.name),
        ['Alpha']
    );

    context.setTime('2026-12-14T00:02:30.000Z');
    assert.deepEqual(context.service.leaderboard().onlinePlayers, []);
});

test('ratings change only after perspective reports agree; quit forfeits immediately', () => {
    const context = setup();
    const firstCards = [card(), card()];
    const secondCards = [card(), card()];
    const first = context.createPlayer('Alpha', 10, firstCards);
    const second = context.createPlayer('Bravo', 10, secondCards);
    const { matchId } = queueMatch(context, first, second);
    assert.equal(context.service.submitResult(first.player, matchId, 'victory').status, 'waiting');
    assert.equal(context.service._state.store.players[first.player.id].rating, 1000);
    assert.equal(context.service.submitResult(second.player, matchId, 'victory').status, 'disputed');
    assert.equal(context.service._state.store.players[first.player.id].rating, 1000);
    const resolved = context.service.submitResult(second.player, matchId, 'defeat');
    assert.equal(resolved.status, 'complete');
    assert.equal(resolved.winner, 0);
    assert.equal(resolved.players[0].ratingChange, 12);
    assert.equal(resolved.players[0].profile.wins, 1);
    const standings = context.service.leaderboard();
    assert.equal(standings.rows.find(row => row.name === 'Alpha').seasonWins, 1);
    assert.equal(standings.rows.find(row => row.name === 'Bravo').seasonWins, 0);

    const another = setup();
    const quitter = another.createPlayer('Quitter');
    const opponent = another.createPlayer('Opponent');
    const match = queueMatch(another, quitter, opponent);
    const quitResult = another.service.submitResult(quitter.player, match.matchId, 'quit');
    assert.equal(quitResult.winner, 1);
    assert.equal(quitResult.status, 'complete');
});

test('season wins increase only for victories', () => {
    const context = setup();
    const first = context.createPlayer('Alpha');
    const second = context.createPlayer('Bravo');
    const { matchId } = queueMatch(context, first, second);

    context.service.submitResult(first.player, matchId, 'draw');
    const result = context.service.submitResult(second.player, matchId, 'draw');
    assert.equal(result.status, 'complete');
    const board = context.service.leaderboard();
    assert.equal(board.rows.find(row => row.name === 'Alpha').seasonWins, 0);
    assert.equal(board.rows.find(row => row.name === 'Bravo').seasonWins, 0);
});

test('round deployments are paired once and return the opposing card snapshot', () => {
    const context = setup();
    const firstCards = [card(), card()];
    const secondCards = [card(), card()];
    const first = context.createPlayer('Alpha', 10, firstCards);
    const second = context.createPlayer('Bravo', 10, secondCards);
    const { matchId } = queueMatch(context, first, second);
    const match = context.service._state.matches.get(matchId);
    const firstCardId = match.players[0].profile.deck[0].id;
    const secondCard = match.players[1].profile.deck[0];
    assert.deepEqual(context.service.deploy(first.player, matchId, {
        round: 1, cardId: firstCardId, slot: 0
    }), { status: 'waiting' });
    assert.throws(() => context.service.deploy(first.player, matchId, {
        round: 1, cardId: firstCardId, slot: 0
    }), /already submitted/);
    context.service.deploy(second.player, matchId, {
        round: 1, cardId: secondCard.id, slot: 4
    });
    const view = context.service.getMatch(first.player, matchId);
    assert.equal(view.round, 1);
    assert.equal(view.opponentDeployment.round, 1);
    assert.equal(view.opponentDeployment.cardId, secondCard.id);
    assert.equal(view.opponentDeployment.name, secondCard.name);
    assert.equal(view.opponentDeployment.slot, 4);
    assert.equal(context.service.getMatch(first.player, matchId).round, 1);
    const waitingForRoundTwo = context.service.getMatch(first.player, matchId, 2);
    assert.equal(waitingForRoundTwo.round, 2);
    assert.equal(waitingForRoundTwo.opponentDeployment, null);
    context.service.deploy(first.player, matchId, { round: 2, cardId: firstCards[1].id, slot: 0 });
    context.service.deploy(second.player, matchId, { round: 2, cardId: secondCards[1].id, slot: 0 });
    const secondRoundView = context.service.getMatch(first.player, matchId, 2);
    assert.equal(secondRoundView.round, 2);
    assert.equal(secondRoundView.opponentDeployment.cardId, secondCards[1].id);
    assert.equal(secondRoundView.opponentDeployment.slot, 0);
    context.service.deploy(first.player, matchId, { round: 3, cardId: null, slot: null });
    context.service.deploy(second.player, matchId, { round: 3, cardId: null, slot: null });
    const passView = context.service.getMatch(first.player, matchId, 3);
    assert.equal(passView.opponentDeployment.cardId, null);
    assert.equal(passView.opponentDeployment.slot, null);
    assert.throws(() => context.service.deploy(first.player, matchId, {
        round: 4, cardId: firstCards[0].id, slot: 4
    }), /cannot be reused/);
});

test('target choices are seat-authenticated, shared, unique, and bounded to the match', () => {
    const context = setup();
    const first = context.createPlayer('Alpha');
    const second = context.createPlayer('Bravo');
    const { matchId } = queueMatch(context, first, second);
    const match = context.service._state.matches.get(matchId);
    const firstSeat = match.players.findIndex(entry => entry.id === first.player.id);
    const actionId = `1:${firstSeat}:2`;
    const submitted = context.service.submitTarget(first.player, matchId, {
        round: 1, actionId, slot: 4
    });
    assert.equal(submitted.status, 'accepted');
    assert.deepEqual(context.service.getMatch(second.player, matchId).targetChoices, [
        { round: 1, actionId, slot: 4, actorSeat: firstSeat }
    ]);
    assert.throws(() => context.service.submitTarget(second.player, matchId, {
        round: 1, actionId: `1:${firstSeat}:0`, slot: 0
    }), /actorSeat/);
    assert.throws(() => context.service.submitTarget(first.player, matchId, {
        round: 1, actionId, slot: 3
    }), /already submitted/);
    assert.throws(() => context.service.submitTarget(second.player, matchId, {
        round: 1, actionId: `1:${1 - firstSeat}:0`, slot: 5
    }), /Target slot/);
});

test('deck snapshots require known character filenames and character-specific bounds', () => {
    const context = setup();
    assert.throws(() => context.service.createSession({
        name: 'Unknown',
        level: 1,
        type: 'water',
        deck: [{ ...card(), name: 'not-a-character' }]
    }), /not a known character/);
    assert.throws(() => context.service.createSession({
        name: 'Too strong',
        level: 1,
        type: 'water',
        deck: [{ ...card(), level: 11 }]
    }), /level must be an integer/);
    assert.throws(() => context.service.createSession({
        name: 'Duplicate',
        level: 1,
        type: 'water',
        deck: [card(), card()].map((entry, index, entries) =>
            index === 1 ? { ...entry, id: entries[0].id } : entry)
    }), /duplicate card IDs/);
    const enhanced = context.createPlayer('Enhanced', 1, [{
        ...card(),
        level: 10,
        enhancement: 1,
        starRanks: ['silver']
    }]);
    assert.equal(enhanced.player.deck[0].enhancement, 1);
    assert.throws(() => context.service.createSession({
        name: 'Rank mismatch',
        level: 1,
        type: 'water',
        deck: [{ ...card(), enhancement: 0, starRanks: ['silver'] }]
    }), /do not match its enhancement/);
});

test('player records persist atomically with only a bearer-token hash', () => {
    const dataFile = fileURLToPath(new URL(`.ranked-test-${randomUUID()}.json`, import.meta.url));
    let timestamp = Date.parse('2026-12-14T00:00:00.000Z');
    const now = () => timestamp;
    try {
        const service = createRankedService({ dataFile, now });
        const created = service.createSession({
            name: 'Persistent',
            level: 2,
            type: 'nature',
            deck: [card()]
        });
        const saved = JSON.parse(readFileSync(dataFile, 'utf8'));
        const record = Object.values(saved.players)[0];
        assert.equal(record.token, undefined);
        assert.equal(record.tokenHash.length, 64);
        assert.notEqual(record.tokenHash, created.token);
        assert.equal(saved.season.seasonNumber, 0);

        delete saved.season.seasonNumber;
        writeFileSync(dataFile, JSON.stringify(saved));
        const reloaded = createRankedService({ dataFile, now });
        assert.equal(reloaded.authenticate(created.token).name, 'Persistent');
        assert.equal(reloaded.leaderboard().seasonNumber, 0);
        timestamp = Date.parse('2026-12-21T00:00:00.000Z');
        assert.equal(reloaded.leaderboard().seasonNumber, 1);
    } finally {
        rmSync(dataFile, { force: true });
    }
});
