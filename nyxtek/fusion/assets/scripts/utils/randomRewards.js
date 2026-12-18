const elements = Object.freeze([
    'fire',
    'water',
    'nature',
    'electric',
    'dark',
    'light'
]);

export function createRandomGemReward(amount) {
    if (!Number.isSafeInteger(amount) || amount < 1) {
        throw new RangeError('Gem reward amount must be a positive safe integer.');
    }

    const element = elements[Math.floor(Math.random() * elements.length)];
    return `${amount} ${element}gems`;
}
