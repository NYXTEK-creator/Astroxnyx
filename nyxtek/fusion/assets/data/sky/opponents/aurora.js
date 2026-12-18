import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const aurora = {
    type: 'light',
    easy: {
        level: 14,
        coins: 2520,
        exp: 1680,
        value: 5,
        firstTime: ['aurelia', createRandomGemReward(4)],
        reward: ['aurelia', 'lucera', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'aurelia', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 10, maxLevel: 12, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 15,
        coins: 2700,
        exp: 1800,
        value: 5,
        firstTime: ['aurelia', createRandomGemReward(5)],
        reward: ['aurelia', 'lucera', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'aurelia', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 11, maxLevel: 13, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 16,
        coins: 2880,
        exp: 1920,
        value: 6,
        firstTime: ['aurelia', createRandomGemReward(6)],
        reward: ['aurelia', 'lucera', createRandomGemReward(5)],
        inventory: createRandomInventory([
            { name: 'aurelia', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'lucera', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 },
            { name: 'solenne', minLevel: 12, maxLevel: 14, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
