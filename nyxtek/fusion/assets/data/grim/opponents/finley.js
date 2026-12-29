import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const finley = {
    type: 'dark',
    easy: {
        level: 11,
        coins: 918,
        exp: 612,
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
        coins: 1377,
        exp: 918,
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
        coins: 1836,
        exp: 1224,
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
