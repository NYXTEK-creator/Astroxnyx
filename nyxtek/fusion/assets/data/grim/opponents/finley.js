import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const finley = {
    type: 'dark',
    easy: {
        level: 11,
        coins: 1020,
        exp: 680,
        value: 3,
        firstTime: ['umbra', createRandomGemReward(2)],
        reward: ['zyth', 'umbrin', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'umbra', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'umbrin', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'zyth', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 12,
        coins: 1530,
        exp: 1020,
        value: 4,
        firstTime: ['zyth', createRandomGemReward(3)],
        reward: ['umbra', 'umbrin', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'umbra', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'umbrin', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'zyth', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 13,
        coins: 2040,
        exp: 1360,
        value: 5,
        firstTime: ['zyth', createRandomGemReward(4)],
        reward: ['umbra', 'umbrin', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'umbra', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'zyth', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'noctis', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
