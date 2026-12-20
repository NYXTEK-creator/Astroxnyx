const loadingText = document.querySelector('.loading-text');

if (!(loadingText instanceof HTMLElement)) {
    throw new Error('Could not find the loading status display.');
}

let destination = 'setup.html';

try {
    const savedProfile = window.localStorage.getItem('fusion-profile');
    if (savedProfile !== null) {
        const profile = JSON.parse(savedProfile);
        const hasStarterProfile = Boolean(
            profile &&
            typeof profile === 'object' &&
            ['fire', 'water', 'nature', 'electric', 'dark', 'light']
                .includes(profile.type) &&
            typeof profile.playerName === 'string' &&
            profile.playerName.trim() &&
            Array.isArray(profile.inventory) &&
            profile.inventory.length > 0 &&
            profile.inventory.every(card =>
                (typeof card === 'string' &&
                    /^[a-z][a-z0-9-]*$/i.test(card)) ||
                (
                    card &&
                    typeof card === 'object' &&
                    typeof card.id === 'string' &&
                    card.id.length > 0 &&
                    typeof card.name === 'string' &&
                    /^[a-z][a-z0-9-]*$/i.test(card.name) &&
                    Number.isSafeInteger(card.level) &&
                    card.level >= 1 &&
                    Number.isSafeInteger(card.experience) &&
                    card.experience >= 0 &&
                    card.experience < card.level ** 2 + 13 * card.level + 86 &&
                    (card.enhancement === undefined ||
                        (Number.isSafeInteger(card.enhancement) &&
                            card.enhancement >= 0))
                )
            )
        );
        if (hasStarterProfile) {
            destination = 'main.html';
        }
    }
} catch (error) {
    console.error('Could not check the saved player profile.', error);
    loadingText.textContent = 'Could not read saved data. Opening setup...';
}

await new Promise(resolve => window.setTimeout(resolve, 700));
const gameRoot = new URL('../../../', import.meta.url);
window.location.replace(new URL(`assets/pages/${destination}`, gameRoot));
