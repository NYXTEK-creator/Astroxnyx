import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const tempest = {
    type: 'electric',
    easy: {
        level: 17,
        coins: 3060,
        exp: 2040,
        value: 6,
        firstTime: ['voltara', createRandomGemReward(4)],
        reward: ['voltara', 'sparkwave', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'voltara', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'sparkwave', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 18,
        coins: 3240,
        exp: 2160,
        value: 6,
        firstTime: ['voltara', createRandomGemReward(5)],
        reward: ['voltara', 'sparkwave', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'voltara', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'sparkwave', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 19,
        coins: 3420,
        exp: 2280,
        value: 7,
        firstTime: ['voltara', createRandomGemReward(6)],
        reward: ['voltara', 'sparkwave', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'voltara', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 },
            { name: 'sparkwave', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
