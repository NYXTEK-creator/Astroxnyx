import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const stratus = {
    type: 'water',
    easy: {
        level: 15,
        coins: 2700,
        exp: 1800,
        value: 5,
        firstTime: ['nerissa', createRandomGemReward(4)],
        reward: ['nerissa', 'tidalyn', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'nerissa', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'tidalyn', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 16,
        coins: 2880,
        exp: 1920,
        value: 6,
        firstTime: ['nerissa', createRandomGemReward(5)],
        reward: ['nerissa', 'tidalyn', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'nerissa', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'tidalyn', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 17,
        coins: 3060,
        exp: 2040,
        value: 6,
        firstTime: ['nerissa', createRandomGemReward(6)],
        reward: ['nerissa', 'tidalyn', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'nerissa', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'tidalyn', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
