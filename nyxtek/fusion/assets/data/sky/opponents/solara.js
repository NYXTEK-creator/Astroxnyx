import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const solara = {
    type: 'light',
    easy: {
        level: 16,
        coins: 2880,
        exp: 1920,
        value: 6,
        firstTime: ['solenne', createRandomGemReward(4)],
        reward: ['solenne', 'aurelia', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'solenne', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 17,
        coins: 3060,
        exp: 2040,
        value: 6,
        firstTime: ['solenne', createRandomGemReward(5)],
        reward: ['solenne', 'aurelia', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'solenne', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 13, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 18,
        coins: 3240,
        exp: 2160,
        value: 6,
        firstTime: ['solenne', createRandomGemReward(6)],
        reward: ['solenne', 'aurelia', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'solenne', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
