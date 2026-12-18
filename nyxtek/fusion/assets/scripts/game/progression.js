import { order as floralOrder } from '../../data/floral/order.js';
import { order as coralOrder } from '../../data/coral/order.js';
import { order as fireOrder } from '../../data/fire/order.js';
import { order as grimOrder } from '../../data/grim/order.js';
import { order as skyOrder } from '../../data/sky/order.js';

const FLORAL_DEFEATED_KEY = 'fusion-floral-defeated-opponents';
const CORAL_DEFEATED_KEY = 'fusion-coral-defeated-opponents';
const FIRE_DEFEATED_KEY = 'fusion-fire-defeated-opponents';
const GRIM_DEFEATED_KEY = 'fusion-grim-defeated-opponents';
const SKY_DEFEATED_KEY = 'fusion-sky-defeated-opponents';
const legacyGrimOpponentIds = Object.freeze({
    raven: 'avery',
    sable: 'beckett',
    morrow: 'callum',
    vesper: 'delaney',
    nyx: 'ellis',
    quinn: 'finley'
});
export const completionDifficulties = Object.freeze(['easy', 'normal', 'hard']);
const difficulties = [...completionDifficulties, 'erect', 'nightmare'];

function getCompletedBattles(order, storageKey, stageName, legacyOpponentIds = {}) {
    const savedProgress = window.localStorage.getItem(storageKey);
    if (savedProgress === null) {
        return new Set();
    }

    const savedBattles = JSON.parse(savedProgress);
    if (!Array.isArray(savedBattles) ||
        !savedBattles.every(battle => {
            if (typeof battle !== 'string') {
                return false;
            }
            const [opponentId, difficulty, extra] = battle.split(':');
            return extra === undefined &&
                order.includes(legacyOpponentIds[opponentId] ?? opponentId) &&
                (difficulty === undefined || difficulties.includes(difficulty));
        })) {
        throw new Error(`Saved ${stageName} progress is invalid.`);
    }

    const completedBattles = new Set(savedBattles.map(battle => {
        const [opponentId, difficulty] = battle.split(':');
        return `${legacyOpponentIds[opponentId] ?? opponentId}:${difficulty ?? 'easy'}`;
    }));
    if (completedBattles.size !== savedBattles.length) {
        throw new Error(`Saved ${stageName} progress contains duplicate battles.`);
    }

    return completedBattles;
}

function getDefeatedCount(order, storageKey, stageName, legacyOpponentIds) {
    return [...getCompletedBattles(order, storageKey, stageName, legacyOpponentIds)]
        .filter(battle => completionDifficulties.includes(battle.split(':')[1]))
        .length;
}

function isOpponentUnlocked(
    order,
    storageKey,
    stageName,
    opponentId,
    difficulty,
    legacyOpponentIds
) {
    const opponentIndex = order.indexOf(opponentId);
    if (opponentIndex === -1) {
        throw new TypeError(`Unknown ${stageName} opponent: "${opponentId}".`);
    }
    if (!difficulties.includes(difficulty)) {
        throw new TypeError(`Unknown ${stageName} difficulty: "${difficulty}".`);
    }
    if (opponentIndex === 0) {
        return true;
    }

    const previousOpponentId = order[opponentIndex - 1];
    return getCompletedBattles(order, storageKey, stageName, legacyOpponentIds)
        .has(`${previousOpponentId}:${difficulty}`);
}

function recordVictory(
    order,
    storageKey,
    stageName,
    opponentId,
    difficulty,
    legacyOpponentIds
) {
    if (!order.includes(opponentId)) {
        throw new TypeError(`Unknown ${stageName} opponent: "${opponentId}".`);
    }
    if (!difficulties.includes(difficulty)) {
        throw new TypeError(`Unknown ${stageName} difficulty: "${difficulty}".`);
    }

    const completedBattles = getCompletedBattles(
        order,
        storageKey,
        stageName,
        legacyOpponentIds
    );
    if (!isOpponentUnlocked(
        order,
        storageKey,
        stageName,
        opponentId,
        difficulty,
        legacyOpponentIds
    )) {
        throw new Error(`This ${stageName} opponent is still locked.`);
    }

    completedBattles.add(`${opponentId}:${difficulty}`);
    const orderedBattles = order.flatMap(id =>
        difficulties
            .filter(level => completedBattles.has(`${id}:${level}`))
            .map(level => `${id}:${level}`)
    );
    window.localStorage.setItem(storageKey, JSON.stringify(orderedBattles));
    return completedBattles.size;
}

export function getFloralDefeatedCount() {
    return getDefeatedCount(floralOrder, FLORAL_DEFEATED_KEY, 'Floral Valley');
}

export function isCoralStageUnlocked() {
    const completedBattles = getCompletedBattles(
        floralOrder,
        FLORAL_DEFEATED_KEY,
        'Floral Valley'
    );
    return difficulties.some(difficulty =>
        floralOrder.every(opponentId =>
            completedBattles.has(`${opponentId}:${difficulty}`)
        )
    );
}

export function resetFloralProgress() {
    window.localStorage.removeItem(FLORAL_DEFEATED_KEY);
}

export function isFloralOpponentUnlocked(opponentId, difficulty) {
    return isOpponentUnlocked(
        floralOrder,
        FLORAL_DEFEATED_KEY,
        'Floral Valley',
        opponentId,
        difficulty
    );
}

export function recordFloralVictory(opponentId, difficulty) {
    return recordVictory(
        floralOrder,
        FLORAL_DEFEATED_KEY,
        'Floral Valley',
        opponentId,
        difficulty
    );
}

export function getCoralDefeatedCount() {
    return getDefeatedCount(coralOrder, CORAL_DEFEATED_KEY, 'Coral Hill');
}

export function resetCoralProgress() {
    window.localStorage.removeItem(CORAL_DEFEATED_KEY);
}

export function isCoralOpponentUnlocked(opponentId, difficulty) {
    const opponentUnlocked = isOpponentUnlocked(
        coralOrder,
        CORAL_DEFEATED_KEY,
        'Coral Hill',
        opponentId,
        difficulty
    );
    return isCoralStageUnlocked() && opponentUnlocked;
}

export function recordCoralVictory(opponentId, difficulty) {
    if (!isCoralOpponentUnlocked(opponentId, difficulty)) {
        throw new Error(
            'Coral Hill is locked until you defeat every Floral Valley opponent on one difficulty.'
        );
    }
    return recordVictory(
        coralOrder,
        CORAL_DEFEATED_KEY,
        'Coral Hill',
        opponentId,
        difficulty
    );
}

export function getFireDefeatedCount() {
    return getDefeatedCount(fireOrder, FIRE_DEFEATED_KEY, 'Fire Mountains');
}

export function resetFireProgress() {
    window.localStorage.removeItem(FIRE_DEFEATED_KEY);
}

export function isFireStageUnlocked() {
    const completedBattles = getCompletedBattles(
        coralOrder,
        CORAL_DEFEATED_KEY,
        'Coral Hill'
    );
    return difficulties.some(difficulty =>
        coralOrder.every(opponentId =>
            completedBattles.has(`${opponentId}:${difficulty}`)
        )
    );
}

export function isFireOpponentUnlocked(opponentId, difficulty) {
    const opponentUnlocked = isOpponentUnlocked(
        fireOrder,
        FIRE_DEFEATED_KEY,
        'Fire Mountains',
        opponentId,
        difficulty
    );
    return isFireStageUnlocked() && opponentUnlocked;
}

export function recordFireVictory(opponentId, difficulty) {
    if (!isFireOpponentUnlocked(opponentId, difficulty)) {
        throw new Error(
            'Fire Mountains is locked until you defeat every Coral Hill opponent on one difficulty.'
        );
    }
    return recordVictory(
        fireOrder,
        FIRE_DEFEATED_KEY,
        'Fire Mountains',
        opponentId,
        difficulty
    );
}

export function getGrimDefeatedCount() {
    return getDefeatedCount(
        grimOrder,
        GRIM_DEFEATED_KEY,
        'Grim village',
        legacyGrimOpponentIds
    );
}

export function resetGrimProgress() {
    window.localStorage.removeItem(GRIM_DEFEATED_KEY);
}

export function isGrimStageUnlocked() {
    const completedBattles = getCompletedBattles(
        fireOrder,
        FIRE_DEFEATED_KEY,
        'Fire Mountains'
    );
    return difficulties.some(difficulty =>
        fireOrder.every(opponentId =>
            completedBattles.has(`${opponentId}:${difficulty}`)
        )
    );
}

export function isGrimOpponentUnlocked(opponentId, difficulty) {
    const opponentUnlocked = isOpponentUnlocked(
        grimOrder,
        GRIM_DEFEATED_KEY,
        'Grim village',
        opponentId,
        difficulty,
        legacyGrimOpponentIds
    );
    return isGrimStageUnlocked() && opponentUnlocked;
}

export function recordGrimVictory(opponentId, difficulty) {
    if (!isGrimOpponentUnlocked(opponentId, difficulty)) {
        throw new Error(
            'Grim village is locked until you defeat every Fire Mountains opponent on one difficulty.'
        );
    }
    return recordVictory(
        grimOrder,
        GRIM_DEFEATED_KEY,
        'Grim village',
        opponentId,
        difficulty,
        legacyGrimOpponentIds
    );
}

export function getSkyDefeatedCount() {
    return getDefeatedCount(skyOrder, SKY_DEFEATED_KEY, 'Sky Island');
}

export function resetSkyProgress() {
    window.localStorage.removeItem(SKY_DEFEATED_KEY);
}

export function isSkyStageUnlocked() {
    const completedBattles = getCompletedBattles(
        grimOrder,
        GRIM_DEFEATED_KEY,
        'Grim Village',
        legacyGrimOpponentIds
    );
    return difficulties.some(difficulty =>
        grimOrder.every(opponentId =>
            completedBattles.has(`${opponentId}:${difficulty}`)
        )
    );
}

export function isSkyOpponentUnlocked(opponentId, difficulty) {
    const opponentUnlocked = isOpponentUnlocked(
        skyOrder,
        SKY_DEFEATED_KEY,
        'Sky Island',
        opponentId,
        difficulty
    );
    return isSkyStageUnlocked() && opponentUnlocked;
}

export function recordSkyVictory(opponentId, difficulty) {
    if (!isSkyOpponentUnlocked(opponentId, difficulty)) {
        throw new Error(
            'Sky Island is locked until you defeat every Grim Village opponent on one difficulty.'
        );
    }
    return recordVictory(
        skyOrder,
        SKY_DEFEATED_KEY,
        'Sky Island',
        opponentId,
        difficulty
    );
}
