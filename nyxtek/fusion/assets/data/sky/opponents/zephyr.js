import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const zephyr = {
    type: 'electric',
    easy: {
        level: 12,
        coins: 2160,
        exp: 1440,
        value: 4,
        firstTime: ['arclight', createRandomGemReward(4)],
        reward: ['sparkwave', 'arclight', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'sparkwave', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'voltara', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 13,
        coins: 2340,
        exp: 1560,
        value: 5,
        firstTime: ['arclight', createRandomGemReward(5)],
        reward: ['sparkwave', 'arclight', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'sparkwave', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 },
            { name: 'voltara', minLevel: 9, maxLevel: 11, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 14,
        coins: 2520,
        exp: 1680,
        value: 5,
        firstTime: ['arclight', createRandomGemReward(6)],
        reward: ['sparkwave', 'arclight', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'sparkwave', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'voltara', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
