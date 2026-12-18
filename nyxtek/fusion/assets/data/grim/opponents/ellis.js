import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const ellis = {
    type: 'light',
    easy: {
        level: 10,
        coins: 960,
        exp: 640,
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
        coins: 1440,
        exp: 960,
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
        coins: 1920,
        exp: 1280,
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
