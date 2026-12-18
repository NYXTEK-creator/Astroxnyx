import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';
import { createRandomGemReward } from '../../../scripts/utils/randomRewards.js';

export const beckett = {
    type: 'fire',
    easy: {
        level: 7,
        coins: 1463,
        exp: 1015,
        value: 3,
        firstTime: ['flambo', createRandomGemReward(2)],
        reward: ['pyrel', 'lavae', createRandomGemReward(2)],
        inventory: createRandomInventory([
            { name: 'flambo', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 2 },
            { name: 'pyrel', minLevel: 6, maxLevel: 10, minCards: 1, maxCards: 2 }
        ], 3)
    },
    normal: {
        level: 8,
        coins: 1170,
        exp: 1421,
        value: 4,
        firstTime: ['pyrel', createRandomGemReward(3)],
        reward: ['flambo', 'lavae', createRandomGemReward(3)],
        inventory: createRandomInventory([
            { name: 'flambo', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 2 },
            { name: 'pyrel', minLevel: 11, maxLevel: 15, minCards: 1, maxCards: 2 }
        ], 3)
    },
    hard: {
        level: 9,
        coins: 1560,
        exp: 2416,
        value: 5,
        firstTime: ['lavae', createRandomGemReward(4)],
        reward: ['flambo', 'pyrel', createRandomGemReward(4)],
        inventory: createRandomInventory([
            { name: 'flambo', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'pyrel', minLevel: 16, maxLevel: 20, minCards: 1, maxCards: 1 },
            { name: 'caldera', minLevel: 1, maxLevel: 5, minCards: 1, maxCards: 1 }
        ], 3)
    }
};
