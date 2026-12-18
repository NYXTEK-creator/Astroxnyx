import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const avery = {
    type: 'water',
    easy: {
        level: 6,
        coins: 1219,
        exp: 846,
        value: 3,
        firstTime: ['hydro', createRandomGemReward(2)],
        reward: ['rivera', 'marine', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'hydro', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'rivera', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'marine', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 7,
        coins: 1706,
        exp: 1184,
        value: 4,
        firstTime: ['rivera', createRandomGemReward(3)],
        reward: ['hydro', 'marine', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'hydro', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'rivera', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'marine', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 8,
        coins: 2901,
        exp: 2012,
        value: 5,
        firstTime: ['marine', createRandomGemReward(4)],
        reward: ['hydro', 'rivera', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'hydro', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'rivera', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'tidalyn', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
