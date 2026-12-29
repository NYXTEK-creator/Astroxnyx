import { createRandomInventory } from '../../../scripts/utils/randomInventory.js';

export const zach = {
    type: 'electric',
    easy: {
        level: 6,
        coins: 318,
        exp: 217,
        value: 3,
        firstTime: 'ember',
        reward: ['flambae', 'aqua', '2 firegems'],
        inventory: createRandomInventory([
            { name: 'eli', minLevel: 5, maxLevel: 7, minCards: 1, maxCards: 'none' },
            { name: 'kera', minLevel: 5, maxLevel: 7, minCards: 1, maxCards: 'none' }
        ], 5)
    },
    normal: {
        level: 7,
        coins: 541,
        exp: 369,
        value: 4,
        firstTime: 'flambae',
        reward: ['ember', 'eli', '3 firegems'],
        inventory: createRandomInventory([
            { name: 'eli', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 'none' },
            { name: 'kera', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 'none' },
            { name: 'electro', minLevel: 1, maxLevel: 3, minCards: 1, maxCards: 1 },
        ], 5)
    },
    hard: {
        level: 8,
        coins: 757,
        exp: 518,
        value: 5,
        firstTime: 'demoni',
        reward: ['flambae', 'lumi', '4 firegems'],
        inventory: createRandomInventory([
            { name: 'eli', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'kera', minLevel: 8, maxLevel: 10, minCards: 1, maxCards: 1 },
            { name: 'electro', minLevel: 1, maxLevel: 3, minCards: 1, maxCards: 'none' },
        ], 5)
    }
};
