import {
    addCoins,
    addGems,
    getInventoryCards,
    getPlayerLevel,
    getPlayerName,
    getPlayerType
} from './saves.js';
import { RANKED_API_BASE_URL } from './rankedConfig.js';

const TOKEN_KEY = 'fusion-ranked-token';
const APPLIED_REWARDS_KEY = 'fusion-ranked-applied-rewards';
const MATCH_KEY = 'fusion-ranked-match';

const connectionStatus = document.querySelector('#ranked-connection-status');
const playerNameLabel = document.querySelector('#ranked-player-name');
const rankLabel = document.querySelector('#ranked-rank');
const recordLabel = document.querySelector('#ranked-record');
const seasonLabel = document.querySelector('#ranked-season');
const queueButton = document.querySelector('#ranked-queue');
const cancelButton = document.querySelector('#ranked-cancel');
const queueStatus = document.querySelector('#ranked-queue-status');
const onlineCount = document.querySelector('#ranked-online-count');
const onlineList = document.querySelector('#ranked-online-list');
const onlineStatus = document.querySelector('#ranked-online-status');
const leaderboardBody = document.querySelector('#ranked-leaderboard');
const leaderboardStatus = document.querySelector('#ranked-leaderboard-status');
const rewardsSection = document.querySelector('#ranked-rewards');
const rewardList = document.querySelector('#ranked-reward-list');
const claimButton = document.querySelector('#ranked-claim');
const rewardStatus = document.querySelector('#ranked-reward-status');

if (!(connectionStatus instanceof HTMLElement) ||
    !(playerNameLabel instanceof HTMLElement) ||
    !(rankLabel instanceof HTMLElement) ||
    !(recordLabel instanceof HTMLElement) ||
    !(seasonLabel instanceof HTMLElement) ||
    !(queueButton instanceof HTMLButtonElement) ||
    !(cancelButton instanceof HTMLButtonElement) ||
    !(queueStatus instanceof HTMLElement) ||
    !(onlineCount instanceof HTMLElement) ||
    !(onlineList instanceof HTMLUListElement) ||
    !(onlineStatus instanceof HTMLElement) ||
    !(leaderboardBody instanceof HTMLElement) ||
    !(leaderboardStatus instanceof HTMLElement) ||
    !(rewardsSection instanceof HTMLElement) ||
    !(rewardList instanceof HTMLElement) ||
    !(claimButton instanceof HTMLButtonElement) ||
    !(rewardStatus instanceof HTMLElement)) {
    throw new Error('Ranked match controls are missing from the page.');
}

connectionStatus.textContent = 'Connecting to the ranked service...';

function getToken() {
    const savedToken = window.localStorage.getItem(TOKEN_KEY);
    if (savedToken) {
        return savedToken;
    }

    const bytes = new Uint8Array(32);
    window.crypto.getRandomValues(bytes);
    const token = [...bytes]
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
    window.localStorage.setItem(TOKEN_KEY, token);
    return token;
}

async function request(path, options = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(`${RANKED_API_BASE_URL}${path}`, {
            ...options,
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${getToken()}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(
                result?.error ?? `Ranked server returned HTTP ${response.status}.`
            );
        }
        if (!result || typeof result !== 'object') {
            throw new Error('The ranked server returned an invalid response.');
        }
        return result;
    } finally {
        window.clearTimeout(timeout);
    }
}

function getDeckSnapshot() {
    const cards = getInventoryCards();
    if (cards.length === 0) {
        throw new Error('Add at least one card to your deck before joining ranked.');
    }
    return cards.map(card => ({
        id: card.id,
        name: card.name,
        level: card.level,
        experience: card.experience,
        enhancement: card.enhancement,
        ...(card.starRanks ? { starRanks: card.starRanks } : {})
    }));
}

async function syncSession() {
    const deck = getDeckSnapshot();
    const result = await request('/api/session', {
        method: 'POST',
        body: JSON.stringify({
            name: getPlayerName(),
            level: getPlayerLevel(),
            type: getPlayerType(),
            deck
        })
    });
    if (!result.player || typeof result.player !== 'object') {
        throw new Error('The ranked server did not return your player profile.');
    }
    renderPlayer(result.player);
    return result.player;
}

function renderPlayer(player) {
    const rating = Number.isSafeInteger(player.rating) ? player.rating : 0;
    const rank = typeof player.rank === 'string' ? player.rank : 'Unranked';
    const seasonWins = Number.isSafeInteger(player.seasonWins) ? player.seasonWins : 0;
    rankLabel.textContent = `${rank} · ${rating} points`;
    recordLabel.textContent = `${seasonWins} wins this season`;
}

function renderRewards(rewards) {
    const pendingRewards = Array.isArray(rewards) ? rewards : [];
    rewardsSection.hidden = pendingRewards.length === 0;
    rewardList.replaceChildren();
    for (const reward of pendingRewards) {
        const entry = document.createElement('li');
        const bundle = reward.bundle ?? reward;
        const parts = [];
        if (Number.isSafeInteger(reward.rank)) {
            parts.push(`#${reward.rank}`);
        }
        if (Number.isSafeInteger(bundle.coins) && bundle.coins > 0) {
            parts.push(`${bundle.coins.toLocaleString()} coins`);
        }
        if (Number.isSafeInteger(bundle.gems) && bundle.gems > 0) {
            parts.push(`${bundle.gems.toLocaleString()} gems`);
        }
        entry.textContent = parts.join(' · ') || 'Weekly ranked reward';
        rewardList.append(entry);
    }
}

function renderLeaderboard(rows) {
    leaderboardBody.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = 4;
        emptyCell.textContent = 'No ranked players yet this week.';
        emptyRow.append(emptyCell);
        leaderboardBody.append(emptyRow);
        return;
    }
    for (const row of rows) {
        const tableRow = document.createElement('tr');
        if (row.isYou === true) {
            tableRow.dataset.player = 'you';
        }
        for (const value of [
            `#${row.rank}`,
            row.name,
            Number.isSafeInteger(row.rating) ? row.rating.toLocaleString() : '—',
            Number.isSafeInteger(row.seasonWins) ? row.seasonWins : 0
        ]) {
            const cell = document.createElement('td');
            cell.textContent = String(value);
            tableRow.append(cell);
        }
        leaderboardBody.append(tableRow);
    }
}

function renderOnlinePlayers(players) {
    if (!Array.isArray(players)) {
        throw new Error('The ranked server returned an invalid online-player list.');
    }
    onlineCount.textContent = `${players.length} player${players.length === 1 ? '' : 's'} online`;
    onlineList.replaceChildren();
    if (players.length === 0) {
        const emptyEntry = document.createElement('li');
        emptyEntry.textContent = 'No ranked players are online right now.';
        onlineList.append(emptyEntry);
        return;
    }
    for (const player of players) {
        if (!player || typeof player.name !== 'string' ||
            !Number.isSafeInteger(player.level) ||
            !Number.isSafeInteger(player.rating)) {
            throw new Error('The ranked server returned an invalid online-player profile.');
        }
        const entry = document.createElement('li');
        entry.textContent =
            `${player.name} · Level ${player.level} · ${player.rating.toLocaleString()} points`;
        onlineList.append(entry);
    }
}

function renderSeason(seasonNumber, endsAt) {
    const end = new Date(endsAt);
    if (!Number.isSafeInteger(seasonNumber) || seasonNumber < 0 ||
        Number.isNaN(end.getTime())) {
        seasonLabel.textContent = '';
        return;
    }
    const remaining = Math.max(0, end.getTime() - Date.now());
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    seasonLabel.textContent =
        `Season ${seasonNumber} · ends in ${days}d ${hours}h`;
}

async function refreshRankedData() {
    leaderboardStatus.textContent = 'Loading leaderboard...';
    queueButton.disabled = true;
    try {
        const health = await request('/api/health');
        if (health.status !== 'ok') {
            throw new Error('The ranked server health check failed.');
        }
        connectionStatus.textContent = 'Connected to the ranked server.';
        connectionStatus.dataset.state = 'connected';
    } catch (error) {
        connectionStatus.textContent =
            `Could not connect to the ranked server: ${error.message}`;
        connectionStatus.dataset.state = 'error';
        leaderboardStatus.textContent = 'Could not load ranked data.';
        return false;
    }

    try {
        playerNameLabel.textContent = `${getPlayerName()} · Level ${getPlayerLevel()}`;
        if (getInventoryCards().length === 0) {
            rankLabel.textContent = 'Add at least one card to your inventory to view your rank.';
            leaderboardStatus.textContent = 'Add a card before loading ranked data.';
            return false;
        }
        const profile = await syncSession();
        const leaderboard = await request('/api/leaderboard');
        renderPlayer(profile);
        renderLeaderboard(leaderboard.rows);
        renderOnlinePlayers(leaderboard.onlinePlayers);
        renderRewards(leaderboard.pendingRewards);
        renderSeason(leaderboard.seasonNumber, leaderboard.endsAt);
        leaderboardStatus.textContent = '';
        connectionStatus.textContent = 'Connected to the ranked server.';
        connectionStatus.dataset.state = 'connected';
        queueButton.disabled = false;
        onlineStatus.textContent =
            'Players active in ranked within the last 90 seconds. Refreshes every 30 seconds.';
        if (onlineRefreshTimer === null) {
            onlineRefreshTimer = window.setInterval(refreshOnlinePlayers, 30_000);
        }
        return true;
    } catch (error) {
        connectionStatus.textContent =
            `Connected, but ranked data could not be loaded: ${error.message}`;
        connectionStatus.dataset.state = 'error';
        leaderboardStatus.textContent = 'Could not load ranked data.';
        queueButton.disabled = true;
        return false;
    }
}

let onlineRefreshTimer = null;
let refreshingOnlinePlayers = false;

async function refreshOnlinePlayers() {
    if (refreshingOnlinePlayers) {
        return;
    }
    refreshingOnlinePlayers = true;
    try {
        const leaderboard = await request('/api/leaderboard');
        renderOnlinePlayers(leaderboard.onlinePlayers);
        onlineStatus.textContent =
            'Players active in ranked within the last 90 seconds. Refreshes every 30 seconds.';
    } catch (error) {
        onlineStatus.textContent = `Could not refresh online players: ${error.message}`;
    } finally {
        refreshingOnlinePlayers = false;
    }
}

function startMatch(match) {
    if (!match || typeof match.id !== 'string' ||
        (match.isBot !== undefined && typeof match.isBot !== 'boolean')) {
        throw new Error('The ranked server returned an invalid match.');
    }
    window.sessionStorage.setItem(MATCH_KEY, JSON.stringify(match));
    window.location.assign(`battle.html?rankedMatch=${encodeURIComponent(match.id)}`);
}

let queueTimer = null;
let queueStartedAt = 0;
let pollingQueue = false;

async function pollQueue() {
    if (pollingQueue) {
        return;
    }
    pollingQueue = true;
    try {
        const result = await request('/api/queue');
        if (result.status === 'matched') {
            stopQueuePolling();
            queueStatus.textContent = result.match?.isBot
                ? 'No players found. Starting a level-matched bot battle...'
                : 'Opponent found. Starting ranked battle...';
            startMatch(result.match);
            return;
        }
        if (result.status === 'waiting') {
            const seconds = Math.floor((Date.now() - queueStartedAt) / 1000);
            queueStatus.textContent =
                `Searching for a nearby rank and level · ${seconds}s`;
            return;
        }
        stopQueuePolling();
        queueStatus.textContent = 'Match search ended.';
    } catch (error) {
        stopQueuePolling();
        queueStatus.textContent = `Match search failed: ${error.message}`;
        queueButton.hidden = false;
        cancelButton.hidden = true;
        queueButton.disabled = false;
    } finally {
        pollingQueue = false;
    }
}

function stopQueuePolling() {
    if (queueTimer !== null) {
        window.clearInterval(queueTimer);
        queueTimer = null;
    }
    queueButton.hidden = false;
    cancelButton.hidden = true;
}

queueButton.addEventListener('click', async () => {
    queueButton.disabled = true;
    queueStatus.textContent = 'Joining matchmaking...';
    try {
        const deck = getDeckSnapshot();
        await syncSession();
        const result = await request('/api/queue', {
            method: 'POST',
            body: JSON.stringify({ level: getPlayerLevel(), deck })
        });
        if (result.status === 'matched') {
            startMatch(result.match);
            return;
        }
        queueStartedAt = Date.now();
        queueButton.hidden = true;
        cancelButton.hidden = false;
        queueStatus.textContent = 'Searching for a nearby rank and level...';
        queueTimer = window.setInterval(pollQueue, 1000);
        await pollQueue();
    } catch (error) {
        queueStatus.textContent = error.message;
        queueButton.disabled = false;
    }
});

cancelButton.addEventListener('click', async () => {
    cancelButton.disabled = true;
    try {
        await request('/api/queue', { method: 'DELETE' });
        stopQueuePolling();
        queueStatus.textContent = 'Match search cancelled.';
        queueButton.disabled = false;
    } catch (error) {
        queueStatus.textContent = `Could not cancel search: ${error.message}`;
    } finally {
        cancelButton.disabled = false;
    }
});

claimButton.addEventListener('click', async () => {
    claimButton.disabled = true;
    rewardStatus.textContent = 'Claiming rewards...';
    try {
        const result = await request('/api/rewards/claim', { method: 'POST' });
        const rewards = Array.isArray(result.claimed)
            ? result.claimed.map(reward => ({
                id: reward.id,
                rank: reward.rank,
                ...(reward.bundle ?? {})
            }))
            : result.rewards;
        if (!Array.isArray(rewards) || rewards.length === 0) {
            rewardStatus.textContent = 'There are no unclaimed rewards.';
            await refreshRankedData();
            return;
        }
        const appliedRewards = new Set(
            JSON.parse(window.localStorage.getItem(APPLIED_REWARDS_KEY) ?? '[]')
        );
        let coins = 0;
        let gems = 0;
        for (const reward of rewards) {
            if (!reward || typeof reward.id !== 'string' ||
                (reward.coins !== undefined &&
                    (!Number.isSafeInteger(reward.coins) || reward.coins < 0)) ||
                (reward.gems !== undefined &&
                    (!Number.isSafeInteger(reward.gems) || reward.gems < 0))) {
                throw new Error('The ranked reward data is invalid.');
            }
            if (appliedRewards.has(reward.id)) {
                continue;
            }
            coins += reward.coins ?? 0;
            gems += reward.gems ?? 0;
