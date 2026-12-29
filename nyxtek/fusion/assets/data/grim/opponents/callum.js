import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const callum = {
    type: 'nature',
    easy: {
        level: 8,
        coins: 756,
        exp: 504,
        value: 3,
        firstTime: ['fysi', createRandomGemReward(2)],
        reward: ['leafyx', 'shrubi', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'fysi', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'leafyx', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'shrubi', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 1 }
        ], 3)
    },
    normal: {
        level: 9,
        coins: 1134,
        exp: 756,
        value: 4,
        firstTime: ['leafyx', createRandomGemReward(3)],
        reward: ['fysi', 'shrubi', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'fysi', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'leafyx', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 },
            { name: 'shrubi', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 1 }
        ], 3)
    },
    hard: {
        level: 10,
        coins: 1512,
        exp: 1008,
        value: 5,
        firstTime: ['shrubi', createRandomGemReward(4)],
        reward: ['fysi', 'leafyx', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'fysi', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'leafyx', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'bloomara', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
