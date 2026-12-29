import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const ellis = {
    type: 'light',
    easy: {
        level: 10,
        coins: 864,
        exp: 576,
        value: 3,
        firstTime: ['auren', createRandomGemReward(2)],
        reward: ['glint', 'siri', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'auren', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'glint', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'siri', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 11,
        coins: 1296,
        exp: 864,
        value: 4,
        firstTime: ['glint', createRandomGemReward(3)],
        reward: ['auren', 'siri', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'auren', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'glint', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'siri', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 12,
        coins: 1728,
        exp: 1152,
        value: 5,
        firstTime: ['siri', createRandomGemReward(4)],
        reward: ['auren', 'glint', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'auren', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'glint', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
