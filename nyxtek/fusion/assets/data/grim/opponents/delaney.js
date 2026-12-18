import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const delaney = {
    type: 'electric',
    easy: {
        level: 9,
        coins: 900,
        exp: 600,
        value: 3,
        firstTime: ['electro', createRandomGemReward(2)],
        reward: ['rappit', 'zappit', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'electro', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'rappit', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'zappit', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 10,
        coins: 1350,
        exp: 900,
        value: 4,
        firstTime: ['rappit', createRandomGemReward(3)],
        reward: ['electro', 'zappit', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'electro', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'rappit', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'zappit', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 11,
        coins: 1800,
        exp: 1200,
        value: 5,
        firstTime: ['zappit', createRandomGemReward(4)],
        reward: ['electro', 'rappit', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'electro', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'rappit', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'arclight', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
