import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const cirrus = {
    type: 'water',
    easy: {
        level: 13,
        coins: 2340,
        exp: 1560,
        value: 5,
        firstTime: ['tidalyn', createRandomGemReward(4)],
        reward: ['tidalyn', 'mariva', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'tidalyn', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 },
            { name: 'nerissa', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 14,
        coins: 2520,
        exp: 1680,
        value: 5,
        firstTime: ['tidalyn', createRandomGemReward(5)],
        reward: ['tidalyn', 'mariva', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'tidalyn', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'nerissa', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 15,
        coins: 2700,
        exp: 1800,
        value: 5,
        firstTime: ['tidalyn', createRandomGemReward(6)],
        reward: ['tidalyn', 'mariva', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'tidalyn', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'mariva', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'nerissa', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
