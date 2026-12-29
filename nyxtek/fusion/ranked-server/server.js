import { createServer } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';

const DEFAULT_DATA_FILE = resolve(dirname(fileURLToPath(import.meta.url)), 'ranked-data.json');
const STARTING_RATING = 1000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_NAME_LENGTH = 24;
const MAX_PROFILE_LEVEL = 1000;
const MAX_RATING = 10_000_000;
const MAX_CARD_LEVEL = 100;
const MAX_SLOT = 4;
const MAX_MATCH_ROUNDS = 100;
const MAX_MATCH_EVENTS = 1000;
const ONLINE_TIMEOUT_MS = 90_000;
const MATCHMAKING_FULL_QUEUE_SIZE = 4;
const MATCHMAKING_BOT_TIMEOUT_MS = 30_000;
const BOT_RANKED_STAT_MULTIPLIER = 0.5;
const PLAYER_TYPES = new Set(['fire', 'water', 'nature', 'electric', 'dark', 'light']);
const RANK_VALUES = ['bronze', 'silver', 'gold'];
const CHARACTER_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/data/characters');
export const RANK_REWARDS = Object.freeze(Array.from({ length: 25 }, (_, index) =>
    Object.freeze({ coins: 10_000 - index * 300, gems: 100 - index * 3 })
));

function loadCharacterCatalog() {
    const catalog = new Map();
    for (const file of readdirSync(CHARACTER_DIRECTORY)) {
        if (!file.endsWith('.js') || file === 'index.js') continue;
        const name = basename(file, '.js').toLowerCase();
        const source = readFileSync(resolve(CHARACTER_DIRECTORY, file), 'utf8');
        const ratingMatch = /(?:["']?rating["']?)\s*:\s*(\d+)/u.exec(source);
        const valueMatch = /(?:["']?value["']?)\s*:\s*["'](bronze|silver|gold)["']/iu.exec(source);
        const rating = Number(ratingMatch?.[1]);
        const baseRank = valueMatch?.[1]?.toLowerCase();
        if (!/^[a-z][a-z0-9-]{0,31}$/u.test(name) ||
            !Number.isSafeInteger(rating) || rating < 1 ||
            !RANK_VALUES.includes(baseRank)) {
            throw new Error(`Character metadata is missing or invalid for ${file}.`);
        }
        catalog.set(name, { rating, baseRank });
    }
    if (catalog.size === 0) throw new Error(`No character files found in ${CHARACTER_DIRECTORY}.`);
    return catalog;
}

const CHARACTER_CATALOG = loadCharacterCatalog();

export function getRewardForRank(rank) {
    if (!Number.isSafeInteger(rank) || rank < 1 || rank > RANK_REWARDS.length) {
        return null;
    }
    return { ...RANK_REWARDS[rank - 1] };
}

export function getWeekId(date = new Date()) {
    const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const daysSinceMonday = (utcDate.getUTCDay() + 6) % 7;
    utcDate.setUTCDate(utcDate.getUTCDate() - daysSinceMonday);
    return utcDate.toISOString().slice(0, 10);
}

export function getWeekEndsAt(weekId) {
    const end = new Date(`${weekId}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 7);
    return end.toISOString();
}

class ApiError extends Error {
    constructor(status, message, code = 'request_error') {
        super(message);
        this.status = status;
        this.code = code;
    }
}

function fail(message, status = 400, code) {
    throw new ApiError(status, message, code);
}

function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateObject(value, label) {
    if (!isRecord(value)) fail(`${label} must be a JSON object.`);
    return value;
}

function validateExactKeys(value, allowed, label) {
    const unexpected = Object.keys(value).find(key => !allowed.includes(key));
    if (unexpected) fail(`${label} contains an unsupported field: ${unexpected}.`);
}

function validateInteger(value, label, min, max) {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
        fail(`${label} must be an integer from ${min} to ${max}.`);
    }
    return value;
}

function normalizeName(value) {
    if (typeof value !== 'string') fail('Name must be a string.');
    const name = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
    if (name.length < 1 || name.length > MAX_NAME_LENGTH ||
        !/^[\p{L}\p{N} _'-]+$/u.test(name)) {
        fail(`Name must be 1-${MAX_NAME_LENGTH} letters, numbers, spaces, apostrophes, or hyphens.`);
    }
    return name;
}

function validateDeck(value) {
    if (!Array.isArray(value) || value.length < 1 || value.length > 15) {
        fail('Deck must contain between 1 and 15 cards.');
    }
    const ids = new Set();
    return value.map((entry, index) => {
        const card = validateObject(entry, `Deck card ${index + 1}`);
        validateExactKeys(card, ['id', 'name', 'level', 'experience', 'enhancement', 'starRanks'],
            `Deck card ${index + 1}`);
        if (typeof card.id !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(card.id)) {
            fail(`Deck card ${index + 1} has an invalid card ID.`);
        }
        const id = card.id.toLowerCase();
        if (ids.has(id)) fail('Deck contains duplicate card IDs.');
        ids.add(id);
        if (typeof card.name !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/iu.test(card.name)) {
            fail(`Deck card ${index + 1} has an invalid card name.`);
        }
        const name = card.name.toLowerCase();
        const character = CHARACTER_CATALOG.get(name);
        if (!character) fail(`Deck card ${index + 1} name is not a known character.`);
        const level = validateInteger(card.level, `Deck card ${index + 1} level`,
            1, Math.min(MAX_CARD_LEVEL, character.rating * 10));
        const experience = validateInteger(card.experience, `Deck card ${index + 1} experience`,
            0, level * level + 13 * level + 85);
        if (experience >= level * level + 13 * level + 86) {
            fail(`Deck card ${index + 1} experience exceeds its level.`);
        }
        if (level === character.rating * 10 && experience !== 0) {
            fail(`Deck card ${index + 1} cannot have experience at maximum level.`);
        }
        const baseRankIndex = RANK_VALUES.indexOf(character.baseRank);
        const maxEnhancement = character.rating * (RANK_VALUES.length - 1 - baseRankIndex);
        let enhancement = card.enhancement === undefined
            ? 0
            : validateInteger(card.enhancement, `Deck card ${index + 1} enhancement`, 0, maxEnhancement);
        let starRanks;
        if (card.starRanks !== undefined) {
            if (!Array.isArray(card.starRanks) || card.starRanks.length !== character.rating ||
                !card.starRanks.every(rank => RANK_VALUES.includes(rank))) {
                fail(`Deck card ${index + 1} starRanks are invalid.`);
            }
            starRanks = [...card.starRanks];
            const rankEnhancement = starRanks.reduce((sum, rank) =>
                sum + RANK_VALUES.indexOf(rank) - baseRankIndex, 0);
            if (rankEnhancement < 0 || rankEnhancement > maxEnhancement ||
                (card.enhancement !== undefined && rankEnhancement !== enhancement)) {
                fail(`Deck card ${index + 1} starRanks do not match its enhancement.`);
            }
            if (card.enhancement === undefined) enhancement = rankEnhancement;
        }
        return {
            id,
            name,
            level,
            experience,
            enhancement,
            ...(starRanks ? { starRanks } : {})
        };
    });
}

function sha256(value) {
    return createHash('sha256').update(value, 'utf8').digest('hex');
}

function makeDefaultStore(weekId) {
    return { version: 1, season: { weekId, seasonNumber: 0 }, players: {} };
}

function loadStore(filePath, weekId) {
    if (!existsSync(filePath)) return makeDefaultStore(weekId);
    try {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
        if (parsed?.version !== 1 || !isRecord(parsed.players) || !isRecord(parsed.season)) {
            throw new Error('Unsupported or invalid ranked data file.');
        }
        parsed.season.seasonNumber ??= 0;
        if (!Number.isSafeInteger(parsed.season.seasonNumber) || parsed.season.seasonNumber < 0) {
            throw new Error('Ranked season number is invalid.');
        }
        return parsed;
    } catch (error) {
        throw new Error(`Could not load ranked data file: ${error.message}`);
    }
}

function sortPlayers(players) {
    return [...players].sort((a, b) =>
        b.weekScore - a.weekScore ||
        b.rating - a.rating ||
        b.wins - a.wins ||
        a.name.localeCompare(b.name)
    );
}

function playerSummary(player, rank) {
    return {
        name: player.name,
        level: player.level,
        type: player.type,
        rating: player.rating,
        wins: player.wins,
        losses: player.losses,
        seasonWins: player.weekWins ?? 0,
        rank
    };
}

export function createRankedService(options = {}) {
    const now = options.now ?? (() => Date.now());
    const filePath = options.dataFile ?? DEFAULT_DATA_FILE;
    const initialDate = new Date(now());
    const store = options.persist === false
        ? makeDefaultStore(getWeekId(initialDate))
        : loadStore(filePath, getWeekId(initialDate));
    const queue = [];
    const matches = new Map();
    const playerMatches = new Map();
    const onlinePlayers = new Map();
    const flush = options.persist === false ? () => {} : () => {
        mkdirSync(dirname(filePath), { recursive: true });
        const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
        try {
            writeFileSync(temporaryPath, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
            renameSync(temporaryPath, filePath);
        } catch (error) {
            try {
                unlinkSync(temporaryPath);
            } catch {}
            throw error;
        }
    };

    function currentDate() {
        return new Date(now());
    }

    function markOnline(player) {
        onlinePlayers.set(player.id, { player, lastSeen: now() });
    }

    function listOnlinePlayers() {
        const timestamp = now();
        for (const [playerId, presence] of onlinePlayers) {
            if (timestamp - presence.lastSeen >= ONLINE_TIMEOUT_MS) {
                onlinePlayers.delete(playerId);
            }
        }
        return [...onlinePlayers.values()]
            .map(({ player }) => ({
                name: player.name,
                level: player.level,
                type: player.type,
                rating: player.rating
            }))
            .sort((first, second) => first.name.localeCompare(second.name));
    }

    function refreshSeason() {
        const weekId = getWeekId(currentDate());
        if (store.season.weekId === weekId) return;
        const ranked = sortPlayers(Object.values(store.players));
        ranked.slice(0, 25).forEach((player, index) => {
            const rank = index + 1;
            player.pendingRewards ??= [];
            player.pendingRewards.push({
                id: `${store.season.weekId}-${rank}-${randomUUID()}`,
                weekId: store.season.weekId,
                rank,
                bundle: getRewardForRank(rank)
            });
        });
        for (const player of Object.values(store.players)) {
            player.weekScore = 0;
            player.weekWins = 0;
        }
        store.season = { weekId, seasonNumber: store.season.seasonNumber + 1 };
        flush();
    }

    function lookupToken(token) {
        const hash = sha256(token);
        return Object.values(store.players).find(player => player.tokenHash === hash) ?? null;
    }

    function authenticate(token) {
        if (!token || typeof token !== 'string') fail('Bearer token is required.', 401, 'unauthorized');
        const player = lookupToken(token);
        if (!player) fail('Bearer token is invalid.', 401, 'unauthorized');
        markOnline(player);
        return player;
    }

    function getRank(player) {
        return sortPlayers(Object.values(store.players)).findIndex(entry => entry.id === player.id) + 1;
    }

    function canMatch(first, second, timestamp, queueSize) {
        const waitA = Math.max(0, timestamp - first.enqueuedAt);
        const waitB = Math.max(0, timestamp - second.enqueuedAt);
        const scarcity = Math.max(0, MATCHMAKING_FULL_QUEUE_SIZE - queueSize);
        const levelRange = Math.min(10,
            1 + Math.floor(Math.max(waitA, waitB) / 30_000) + scarcity);
        const ratingRange = Math.min(2000,
            100 + Math.floor(Math.max(waitA, waitB) / 15_000) * 100 + scarcity * 100);
        return Math.abs(first.profile.level - second.profile.level) <= levelRange &&
            Math.abs(first.profile.rating - second.profile.rating) <= ratingRange;
    }

    function findBestPartnerIndex(entry, timestamp, queueSize) {
        const candidates = queue
            .map((candidate, index) => ({ candidate, index }))
            .filter(({ candidate }) =>
                candidate.playerId !== entry.playerId &&
                canMatch(entry, candidate, timestamp, queueSize)
            );
        candidates.sort((a, b) =>
            Math.abs(entry.profile.rating - a.candidate.profile.rating) -
                Math.abs(entry.profile.rating - b.candidate.profile.rating) ||
            Math.abs(entry.profile.level - a.candidate.profile.level) -
                Math.abs(entry.profile.level - b.candidate.profile.level) ||
            a.candidate.enqueuedAt - b.candidate.enqueuedAt
        );
        return candidates[0]?.index ?? -1;
    }

    function makeMatch(first, second) {
        const id = randomUUID();
        const match = {
            id,
            seed: randomBytes(4).readUInt32BE(0),
            status: 'active',
            round: 1,
            createdAt: now(),
            players: [first, second].map((entry, seat) => ({
                id: entry.playerId,
                seat,
                profile: entry.profile,
                isBot: entry.isBot === true,
                deployments: new Map(),
                playedCardIds: new Set(),
                seenDeploymentRound: 0,
                resultReport: null
            })),
            deploymentHistory: new Map(),
            targetChoices: [],
            result: null
        };
        matches.set(id, match);
        match.players.forEach(player => playerMatches.set(player.id, id));
        return match;
    }

    function makeBotEntry(player) {
        return {
            playerId: randomUUID(),
            isBot: true,
            enqueuedAt: now(),
            profile: {
                name: 'Ranked Bot',
                level: player.profile.level,
                type: player.profile.type,
                rating: player.profile.rating,
                deck: player.profile.deck.map(card => ({
                    ...card,
                    id: randomUUID(),
                    ...(card.starRanks ? { starRanks: [...card.starRanks] } : {})
                }))
            }
        };
    }

    function matchWithBot(waiting, timestamp) {
        if (timestamp - waiting.enqueuedAt < MATCHMAKING_BOT_TIMEOUT_MS) {
            return null;
        }
        const queueIndex = queue.indexOf(waiting);
        if (queueIndex < 0) return null;
        queue.splice(queueIndex, 1);
        const match = makeMatch(waiting, makeBotEntry(waiting));
        const seat = match.players.findIndex(entry => entry.id === waiting.playerId);
        return { status: 'matched', match: matchSummary(match, seat) };
    }

    function matchSummary(match, seat) {
        const opponent = match.players[1 - seat];
        return {
            id: match.id,
            seat,
            seed: match.seed,
            isBot: opponent.isBot,
            opponent: {
                name: opponent.profile.name,
                level: opponent.profile.level,
                type: opponent.profile.type,
                rating: opponent.profile.rating,
                deck: opponent.profile.deck
            }
        };
    }

    function queueStatus(player) {
        const matchId = playerMatches.get(player.id);
        const activeMatch = matchId ? matches.get(matchId) : null;
        if (activeMatch?.status === 'active') {
            const seat = activeMatch.players.findIndex(entry => entry.id === player.id);
            return { status: 'matched', match: matchSummary(activeMatch, seat) };
        }
        const waiting = queue.find(entry => entry.playerId === player.id);
        return waiting ? { status: 'waiting' } : { status: 'idle' };
    }

    function resolveMatch(match, winnerSeat, draw = false) {
        if (match.result) return match.result;
        const botSeat = match.players.findIndex(entry => entry.isBot);
        if (botSeat >= 0) {
            const bot = match.players[botSeat];
            const humanSeat = 1 - botSeat;
            const humanEntry = match.players[humanSeat];
            const human = store.players[humanEntry.id];
            const expected = 1 / (1 + 10 ** ((bot.profile.rating - human.rating) / 400));
            const actual = draw ? 0.5 : winnerSeat === humanSeat ? 1 : 0;
            const change = Math.round(
                24 * BOT_RANKED_STAT_MULTIPLIER * (actual - expected)
            );
            human.rating = Math.max(0, Math.min(MAX_RATING, human.rating + change));
            if (draw) {
                human.weekScore += BOT_RANKED_STAT_MULTIPLIER;
            } else if (winnerSeat === humanSeat) {
                human.wins += 1;
                human.weekScore += 3 * BOT_RANKED_STAT_MULTIPLIER;
                human.weekWins = (human.weekWins ?? 0) + 1;
            } else {
                human.losses += 1;
            }
            match.status = 'complete';
            match.result = {
                complete: true,
                winner: draw ? null : winnerSeat,
                players: match.players.map(entry => entry.isBot
                    ? {
                        seat: entry.seat,
                        name: entry.profile.name,
                        rating: entry.profile.rating,
                        ratingChange: -change,
                        profile: { ...entry.profile, wins: 0, losses: 0, seasonWins: 0, rank: 'Bot' }
                    }
                    : {
                        seat: entry.seat,
                        name: human.name,
                        rating: human.rating,
                        ratingChange: change,
                        profile: playerSummary(human, getRank(human))
                    })
            };
            flush();
            return match.result;
        }
        const first = store.players[match.players[0].id];
        const second = store.players[match.players[1].id];
        const expected = 1 / (1 + 10 ** ((second.rating - first.rating) / 400));
        let changeA = draw ? 0 : Math.round(24 * ((winnerSeat === 0 ? 1 : 0) - expected));
        if (draw) changeA = Math.round(24 * (0.5 - expected));
        const changeB = -changeA;
        first.rating = Math.max(0, Math.min(MAX_RATING, first.rating + changeA));
        second.rating = Math.max(0, Math.min(MAX_RATING, second.rating + changeB));
        if (draw) {
            first.weekScore += 1;
            second.weekScore += 1;
        } else {
            const winner = winnerSeat === 0 ? first : second;
            const loser = winnerSeat === 0 ? second : first;
            winner.wins += 1;
            loser.losses += 1;
            winner.weekScore += 3;
            winner.weekWins = (winner.weekWins ?? 0) + 1;
        }
        match.status = 'complete';
        match.result = {
            complete: true,
            winner: draw ? null : winnerSeat,
            players: match.players.map(seat => {
                const player = store.players[seat.id];
                return {
                    seat: seat.seat,
                    name: player.name,
                    rating: player.rating,
                    ratingChange: seat.seat === 0 ? changeA : changeB,
                    profile: playerSummary(player, getRank(player))
                };
            })
        };
        flush();
        return match.result;
    }

    function getMatchForPlayer(match, playerId, requestedRound) {
        const seat = match.players.findIndex(entry => entry.id === playerId);
        if (seat < 0) fail('You are not a participant in this match.', 403, 'forbidden');
        const own = match.players[seat];
        const opponent = match.players[1 - seat];
        const completedRounds = [...match.deploymentHistory.keys()].sort((a, b) => a - b);
        const roundToRead = requestedRound ?? completedRounds.find(round => round > own.seenDeploymentRound);
        let opponentDeployment = null;
        let responseRound = requestedRound ?? match.round;
        if (roundToRead !== undefined) {
            const deployments = match.deploymentHistory.get(roundToRead);
            if (deployments) {
                opponentDeployment = { round: roundToRead, ...deployments[1 - seat] };
                responseRound = roundToRead;
            }
        }
        return {
            status: match.status,
            round: responseRound,
            opponent: {
                name: opponent.profile.name,
                level: opponent.profile.level,
                type: opponent.profile.type,
                rating: opponent.profile.rating,
                deck: opponent.profile.deck
            },
            opponentDeployment,
            targetChoices: match.targetChoices.map(choice => ({ ...choice })),
            ...(match.result ? { result: match.result } : {})
        };
    }

    return {
        deletePlayer(token) {
            refreshSeason();
            if (typeof token !== 'string') {
                fail('Bearer token is required.', 401, 'unauthorized');
            }
            const player = lookupToken(token);
            if (!player) {
                flush();
                return false;
            }

            for (let index = queue.length - 1; index >= 0; index -= 1) {
                if (queue[index].playerId === player.id) queue.splice(index, 1);
            }

            const activeMatchId = playerMatches.get(player.id);
            const activeMatch = activeMatchId ? matches.get(activeMatchId) : null;
            if (activeMatch?.status === 'active') {
                const seat = activeMatch.players.findIndex(entry => entry.id === player.id);
                if (seat >= 0) resolveMatch(activeMatch, 1 - seat);
            }

            delete store.players[player.id];
            onlinePlayers.delete(player.id);
            playerMatches.delete(player.id);
            flush();
            return true;
        },

        createSession({ token, name, level, type, deck }) {
            refreshSeason();
            const normalizedName = normalizeName(name);
            const profileLevel = validateInteger(level, 'Level', 1, MAX_PROFILE_LEVEL);
            if (typeof type !== 'string' || !PLAYER_TYPES.has(type)) {
                fail('Type must be fire, water, nature, electric, dark, or light.');
            }
            const snapshot = validateDeck(deck);
            let player = token ? lookupToken(token) : null;
            if (!player) {
                const sessionToken = token ?? randomBytes(32).toString('hex');
                if (!/^[A-Za-z0-9_-]{32,128}$/u.test(sessionToken)) {
                    fail('A new bearer token must be a random 32-128 character URL-safe string.');
                }
                if (lookupToken(sessionToken)) fail('Bearer token is already assigned.', 409, 'token_conflict');
                player = {
                    id: randomUUID(),
                    tokenHash: sha256(sessionToken),
                    name: normalizedName,
                    level: profileLevel,
                    type,
                    deck: snapshot,
                    rating: STARTING_RATING,
                    wins: 0,
                    losses: 0,
                    weekScore: 0,
                    weekWins: 0,
                    pendingRewards: []
                };
                store.players[player.id] = player;
                flush();
                markOnline(player);
                return { player: playerSummary(player, getRank(player)), token: sessionToken };
            }
            player.name = normalizedName;
            player.level = profileLevel;
            player.type = type;
            player.deck = snapshot;
            flush();
            markOnline(player);
            return { player: playerSummary(player, getRank(player)) };
        },

        authenticate,

        enqueue(player, queuePayload) {
            refreshSeason();
            if (queuePayload !== undefined) {
                validateObject(queuePayload, 'Queue');
                validateExactKeys(queuePayload, ['level', 'deck'], 'Queue');
                player.level = validateInteger(queuePayload.level, 'Level', 1, MAX_PROFILE_LEVEL);
                player.deck = validateDeck(queuePayload.deck);
                flush();
            }
            const existing = queueStatus(player);
            if (existing.status === 'matched') return existing;
            if (existing.status === 'waiting') {
                const waiting = queue.find(entry => entry.playerId === player.id);
                waiting.profile.name = player.name;
                waiting.profile.level = player.level;
                waiting.profile.type = player.type;
                waiting.profile.rating = player.rating;
                waiting.profile.deck = player.deck.map(card => ({ ...card }));
                const partnerIndex = findBestPartnerIndex(waiting, now(), queue.length);
                if (partnerIndex >= 0) {
                    const [partner] = queue.splice(partnerIndex, 1);
                    queue.splice(queue.indexOf(waiting), 1);
                    const match = makeMatch(waiting, partner);
                    const seat = match.players.findIndex(entry => entry.id === player.id);
                    return { status: 'matched', match: matchSummary(match, seat) };
                }
                const botMatch = matchWithBot(waiting, now());
                if (botMatch) return botMatch;
                return existing;
            }
            const entry = {
                playerId: player.id,
                enqueuedAt: now(),
                profile: {
                    name: player.name,
                    level: player.level,
                    type: player.type,
                    rating: player.rating,
                    deck: player.deck.map(card => ({ ...card }))
                }
            };
            const partnerIndex = findBestPartnerIndex(entry, now(), queue.length + 1);
            if (partnerIndex >= 0) {
                const [partner] = queue.splice(partnerIndex, 1);
                const match = makeMatch(partner, entry);
                return { status: 'matched', match: matchSummary(match, 1) };
            }
            queue.push(entry);
            return { status: 'waiting' };
        },

        submitTarget(player, id, payload) {
            refreshSeason();
            validateObject(payload, 'Target');
            validateExactKeys(payload, ['round', 'actionId', 'slot'], 'Target');
            const round = validateInteger(payload.round, 'Round', 1, MAX_MATCH_ROUNDS);
            if (typeof payload.actionId !== 'string') fail('actionId must be a string.');
            const action = /^(\d+):([01]):(\d+)$/u.exec(payload.actionId);
            if (!action || Number(action[1]) !== round || Number(action[3]) > MAX_SLOT ||
                payload.actionId !== `${round}:${action[2]}:${Number(action[3])}`) {
                fail('actionId must be ${round}:${actorSeat}:${attackerLaneIndex}.');
            }
            const slot = validateInteger(payload.slot, 'Target slot', 0, MAX_SLOT);
            const match = matches.get(id);
            if (!match) fail('Match not found.', 404, 'not_found');
            if (match.status !== 'active') fail('Match is already complete.', 409, 'match_complete');
            const actorSeat = match.players.findIndex(entry => entry.id === player.id);
            if (actorSeat < 0) fail('You are not a participant in this match.', 403, 'forbidden');
            if (Number(action[2]) !== actorSeat) {
                fail('actionId actorSeat must identify your local seat.', 403, 'forbidden');
            }
            if (round > match.round) {
                fail('Target event cannot belong to a future round.', 409, 'wrong_turn');
            }
            if (match.targetChoices.some(choice => choice.actionId === payload.actionId)) {
                fail('A target was already submitted for this actionId.', 409, 'duplicate_target');
            }
            if (match.targetChoices.length >= MAX_MATCH_EVENTS) {
                fail('Match target event limit reached.', 409, 'event_limit');
            }
            const choice = { round, actionId: payload.actionId, slot, actorSeat };
            match.targetChoices.push(choice);
            return { status: 'accepted', targetChoice: choice };
        },

        pollQueue(player) {
            refreshSeason();
            const status = queueStatus(player);
            if (status.status !== 'waiting') return status;
            const waiting = queue.find(entry => entry.playerId === player.id);
            const partnerIndex = findBestPartnerIndex(waiting, now(), queue.length);
            if (partnerIndex < 0) {
                return matchWithBot(waiting, now()) ?? status;
            }
            const [partner] = queue.splice(partnerIndex, 1);
            queue.splice(queue.indexOf(waiting), 1);
            const match = makeMatch(waiting, partner);
            const seat = match.players.findIndex(entry => entry.id === player.id);
            return { status: 'matched', match: matchSummary(match, seat) };
        },

        cancelQueue(player) {
            const index = queue.findIndex(entry => entry.playerId === player.id);
            if (index >= 0) queue.splice(index, 1);
            return { status: queueStatus(player).status };
        },

        getMatch(player, id, requestedRound) {
            refreshSeason();
            if (requestedRound !== undefined) {
                validateInteger(requestedRound, 'Round', 1, MAX_MATCH_ROUNDS);
            }
            const match = matches.get(id);
            if (!match) fail('Match not found.', 404, 'not_found');
            return getMatchForPlayer(match, player.id, requestedRound);
        },

        deploy(player, id, payload) {
            refreshSeason();
            validateObject(payload, 'Deployment');
            validateExactKeys(payload, ['round', 'cardId', 'slot'], 'Deployment');
            const round = validateInteger(payload.round, 'Round', 1, MAX_MATCH_ROUNDS);
            const cardId = typeof payload.cardId === 'string'
                ? payload.cardId.toLowerCase()
                : payload.cardId;
            const slot = payload.slot;
            if (cardId !== null && (typeof cardId !== 'string' ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(cardId))) {
                fail('cardId must be a card UUID or null.');
            }
            if (slot !== null) validateInteger(slot, 'Slot', 0, MAX_SLOT);
            if ((cardId === null) !== (slot === null)) {
                fail('cardId and slot must both be null (pass) or both be set.');
            }
            const match = matches.get(id);
            if (!match) fail('Match not found.', 404, 'not_found');
            if (match.status !== 'active') fail('Match is already complete.', 409, 'match_complete');
            const seat = match.players.findIndex(entry => entry.id === player.id);
            if (seat < 0) fail('You are not a participant in this match.', 403, 'forbidden');
            if (round !== match.round) fail(`It is not round ${round}.`, 409, 'wrong_turn');
            const own = match.players[seat];
            if (own.deployments.has(round)) fail('A deployment was already submitted for this round.', 409, 'duplicate_deployment');
            own.seenDeploymentRound = Math.max(own.seenDeploymentRound, round - 1);
            if (cardId !== null) {
                if (!own.profile.deck.some(card => card.id === cardId)) fail('Card is not in your submitted deck.', 400, 'invalid_card');
                if (own.playedCardIds.has(cardId)) fail('A played card cannot be reused.', 400, 'invalid_card');
            }
            const submittedCard = cardId === null
                ? null
                : own.profile.deck.find(card => card.id === cardId);
            own.deployments.set(round, cardId === null
                ? { cardId: null, name: null, level: null, experience: null, enhancement: null, starRanks: null, slot: null }
                : {
                    cardId,
                    name: submittedCard.name,
                    level: submittedCard.level,
                    experience: submittedCard.experience,
                    enhancement: submittedCard.enhancement,
                    starRanks: submittedCard.starRanks ?? null,
                    slot
                });
            if (cardId !== null) own.playedCardIds.add(cardId);
            if (!match.players[1 - seat].deployments.has(round)) return { status: 'waiting' };
            const roundDeployments = match.players.map(entry => entry.deployments.get(round));
            match.deploymentHistory.set(round, roundDeployments);
            if (match.round < MAX_MATCH_ROUNDS) match.round += 1;
            return { status: 'waiting' };
        },

        submitResult(player, id, outcome) {
            refreshSeason();
            if (!['victory', 'defeat', 'draw', 'quit'].includes(outcome)) {
                fail('Outcome must be victory, defeat, draw, or quit.');
            }
            const match = matches.get(id);
            if (!match) fail('Match not found.', 404, 'not_found');
            const seat = match.players.findIndex(entry => entry.id === player.id);
            if (seat < 0) fail('You are not a participant in this match.', 403, 'forbidden');
            if (match.result) return { status: 'complete', ...match.result };
            if (outcome === 'quit') {
                const result = resolveMatch(match, 1 - seat);
                return { status: 'complete', ...result };
            }
            match.players[seat].resultReport = outcome;
            const botSeat = match.players.findIndex(entry => entry.isBot);
            if (botSeat >= 0) {
                match.players[botSeat].resultReport = outcome === 'victory'
                    ? 'defeat'
                    : outcome === 'defeat' ? 'victory' : 'draw';
            }
            const reports = match.players.map(entry => entry.resultReport);
            if (reports.some(report => report === null)) return { status: 'waiting' };
            if (reports[0] === 'draw' && reports[1] === 'draw') {
                return { status: 'complete', ...resolveMatch(match, null, true) };
            }
            if (reports[0] === 'victory' && reports[1] === 'defeat') {
                return { status: 'complete', ...resolveMatch(match, 0) };
            }
            if (reports[1] === 'victory' && reports[0] === 'defeat') {
                return { status: 'complete', ...resolveMatch(match, 1) };
            }
            return { status: 'disputed' };
        },

        leaderboard(player = null) {
            refreshSeason();
            if (player) markOnline(player);
            const rows = sortPlayers(Object.values(store.players)).slice(0, 100).map((entry, index) => ({
                rank: index + 1,
                name: entry.name,
                rating: entry.rating,
                seasonWins: entry.weekWins ?? 0
            }));
            return {
                weekId: store.season.weekId,
                seasonNumber: store.season.seasonNumber,
                endsAt: getWeekEndsAt(store.season.weekId),
                rows,
                onlinePlayers: listOnlinePlayers(),
                pendingRewards: player ? (player.pendingRewards ?? []).map(reward => ({ ...reward, bundle: { ...reward.bundle } })) : []
            };
        },

        claimRewards(player) {
            refreshSeason();
            const rewards = player.pendingRewards ?? [];
            player.pendingRewards = [];
            flush();
            return { claimed: rewards.map(reward => ({ ...reward, bundle: { ...reward.bundle } })) };
        },

        _state: { store, queue, matches }
    };
}

function readBearer(request, required = true) {
    const header = request.headers.authorization;
    if (!header && !required) return null;
    const match = typeof header === 'string' ? /^Bearer ([A-Za-z0-9_-]{32,128})$/u.exec(header) : null;
    if (!match) fail('Authorization must use a Bearer token.', 401, 'unauthorized');
    return match[1];
}

function sendJson(response, status, value, headers = {}) {
    const body = JSON.stringify(value);
    response.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'content-length': Buffer.byteLength(body),
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        ...headers
    });
    response.end(body);
}

async function readJson(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) fail('Request body exceeds 64 KiB.', 413, 'body_too_large');
        chunks.push(chunk);
    }
    if (size === 0) fail('Request body must be JSON.');
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        fail('Request body contains invalid JSON.');
    }
}

export function createRankedServer(options = {}) {
    const service = options.service ?? createRankedService(options);
    const configuredBasePath = options.basePath ?? process.env.BASE_PATH ?? '';
    if (typeof configuredBasePath !== 'string') {
        throw new TypeError('BASE_PATH must be a URL path.');
    }
    const basePathSegments = configuredBasePath.split('/').filter(Boolean);
    if (basePathSegments.some(segment =>
        segment === '.' ||
        segment === '..' ||
        !/^[A-Za-z0-9._~-]+$/u.test(segment)
    )) {
        throw new TypeError('BASE_PATH must contain only URL path segments.');
    }
    const basePath = basePathSegments.length > 0
        ? `/${basePathSegments.join('/')}`
        : '';
    const allowedOrigins = options.allowedOrigins ??
        (process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim()).filter(Boolean) : ['*']);
    const rateLimit = options.rateLimit ?? 120;
    const rateWindowMs = options.rateWindowMs ?? 60_000;
    const requests = new Map();

    const server = createServer(async (request, response) => {
        const origin = request.headers.origin;
        if (origin && allowedOrigins.includes('*')) {
            response.setHeader('access-control-allow-origin', '*');
        } else if (origin && allowedOrigins.includes(origin)) {
            response.setHeader('access-control-allow-origin', origin);
            response.setHeader('vary', 'Origin');
        } else if (origin) {
            sendJson(response, 403, { error: 'Origin is not allowed.', code: 'origin_denied' });
            return;
        }
        response.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS');
        response.setHeader('access-control-allow-headers', 'Authorization, Content-Type');
        if (request.method === 'OPTIONS') {
            response.writeHead(204);
            response.end();
            return;
        }

        const address = request.socket.remoteAddress ?? 'unknown';
        const timestamp = Date.now();
        const previous = requests.get(address);
        if (!previous || timestamp - previous.start >= rateWindowMs) {
            requests.set(address, { start: timestamp, count: 1 });
        } else if (++previous.count > rateLimit) {
            sendJson(response, 429, { error: 'Too many requests. Try again shortly.', code: 'rate_limited' });
            return;
        }
        if (requests.size > 10_000) {
            for (const [key, bucket] of requests) {
                if (timestamp - bucket.start >= rateWindowMs) requests.delete(key);
            }
        }

        try {
            const url = new URL(request.url, 'http://localhost');
            let path = url.pathname;
            if (basePath) {
                if (path === basePath) {
                    path = '/';
                } else if (path.startsWith(`${basePath}/`)) {
                    path = path.slice(basePath.length);
                } else {
                    fail('Route not found.', 404, 'not_found');
                }
            }
            if (request.method === 'GET' && path === '/api/health') {
                sendJson(response, 200, { status: 'ok' });
                return;
            }
            if (request.method === 'POST' && path === '/api/session') {
                const body = validateObject(await readJson(request), 'Session');
                validateExactKeys(body, ['name', 'level', 'type', 'deck'], 'Session');
                const token = readBearer(request, false);
                sendJson(response, 200, service.createSession({ token, ...body }));
                return;
            }
            if (request.method === 'DELETE' && path === '/api/session') {
                const token = readBearer(request, false);
                sendJson(response, 200, {
                    deleted: token ? service.deletePlayer(token) : false
                });
                return;
            }
            if (request.method === 'GET' && path === '/api/leaderboard') {
                const token = readBearer(request, false);
                const player = token ? service.authenticate(token) : null;
                sendJson(response, 200, service.leaderboard(player));
                return;
            }
            const token = readBearer(request);
            const player = service.authenticate(token);
            if (request.method === 'POST' && path === '/api/queue') {
                const hasBody = Number(request.headers['content-length'] ?? 0) > 0 ||
                    request.headers['transfer-encoding'] !== undefined;
                const body = hasBody ? await readJson(request) : undefined;
                sendJson(response, 200, service.enqueue(player, body));
                return;
            }
            if (request.method === 'GET' && path === '/api/queue') {
                sendJson(response, 200, service.pollQueue(player));
                return;
            }
            if (request.method === 'DELETE' && path === '/api/queue') {
                sendJson(response, 200, service.cancelQueue(player));
                return;
            }
            const matchPath = /^\/api\/matches\/([0-9a-f-]{36})(?:\/(deploy|result|target))?$/iu.exec(path);
            if (matchPath) {
                const [, id, action] = matchPath;
                if (!action && request.method === 'GET') {
                    const roundParam = url.searchParams.get('round');
                    const round = roundParam === null ? undefined : Number(roundParam);
                    sendJson(response, 200, service.getMatch(player, id, round));
                    return;
                }
                if (action === 'deploy' && request.method === 'POST') {
                    sendJson(response, 200, service.deploy(player, id, await readJson(request)));
                    return;
                }
                if (action === 'result' && request.method === 'POST') {
                    const body = validateObject(await readJson(request), 'Result');
                    validateExactKeys(body, ['outcome'], 'Result');
                    sendJson(response, 200, service.submitResult(player, id, body.outcome));
                    return;
                }
                if (action === 'target' && request.method === 'POST') {
                    sendJson(response, 200, service.submitTarget(player, id, await readJson(request)));
                    return;
                }
            }
            if (request.method === 'POST' && path === '/api/rewards/claim') {
                sendJson(response, 200, service.claimRewards(player));
                return;
            }
            fail('Route not found.', 404, 'not_found');
        } catch (error) {
            if (response.headersSent) {
                response.destroy();
                return;
            }
            const status = error instanceof ApiError ? error.status : 500;
            if (status === 500) console.error(error);
            sendJson(response, status, {
                error: status === 500 ? 'Internal server error.' : error.message,
                code: error.code ?? 'internal_error'
            });
        }
    });
    return { server, service };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const port = Number(process.env.PORT ?? 8787);
    if (!Number.isInteger(port) || port < 1 || port > 65_535) {
        console.error('PORT must be an integer from 1 to 65535.');
        process.exitCode = 1;
    } else {
        const { server } = createRankedServer();
        server.listen(port, process.env.HOST ?? '0.0.0.0', () => {
            console.log(`Ranked server listening on ${process.env.HOST ?? '0.0.0.0'}:${port}`);
        });
    }
}
