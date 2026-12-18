import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const aether = {
    type: 'light',
    easy: {
        level: 18,
        coins: 3240,
        exp: 2160,
        value: 6,
        firstTime: ['lucera', createRandomGemReward(4)],
        reward: ['lucera', 'solenne', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'lucera', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 14, maxLevel: 16, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 19,
        coins: 3420,
        exp: 2280,
        value: 7,
        firstTime: ['lucera', createRandomGemReward(5)],
        reward: ['lucera', 'solenne', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'lucera', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 15, maxLevel: 17, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 20,
        coins: 3600,
        exp: 2400,
        value: 7,
        firstTime: ['lucera', createRandomGemReward(6)],
        reward: ['lucera', 'solenne', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'lucera', minLevel: 16, maxLevel: 18, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 16, maxLevel: 18, minCards: 1, maxCards: 1 },
            { name: 'aurelia', minLevel: 16, maxLevel: 18, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
