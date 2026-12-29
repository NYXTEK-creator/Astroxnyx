import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const zephyr = {
    type: 'electric',
    easy: {
        level: 12,
        coins: 1944,
        exp: 1296,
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
        coins: 2106,
        exp: 1404,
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
        coins: 2268,
        exp: 1512,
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
