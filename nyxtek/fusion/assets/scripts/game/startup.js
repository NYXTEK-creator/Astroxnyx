const loadingText = document.querySelector('.loading-text');

if (!(loadingText instanceof HTMLElement)) {
    throw new Error('Could not find the loading status display.');
}

const gameDataModules = [
    import('../../data/characters/index.js'),
    import('../../data/types/index.js'),
    import('../../data/game/level.js'),
    import('../../data/floral/order.js'),
    import('../../data/floral/opponents/issac.js'),
    import('../../data/floral/opponents/lucas.js'),
    import('../../data/floral/opponents/lucy.js'),
    import('../../data/coral/order.js'),
    import('../../data/coral/opponents/liam.js'),
    import('../../data/coral/opponents/lorah.js'),
    import('../../data/coral/opponents/marie.js'),
    import('../../data/coral/opponents/zach.js'),
    import('../../data/fire/order.js'),
    import('../../data/fire/opponents/ethan.js'),
    import('../../data/fire/opponents/isaiah.js'),
    import('../../data/fire/opponents/joseph.js'),
    import('../../data/fire/opponents/kris.js'),
    import('../../data/fire/opponents/matthew.js'),
    import('../../data/grim/order.js'),
    import('../../data/grim/opponents/avery.js'),
    import('../../data/grim/opponents/beckett.js'),
    import('../../data/grim/opponents/callum.js'),
    import('../../data/grim/opponents/delaney.js'),
    import('../../data/grim/opponents/ellis.js'),
    import('../../data/grim/opponents/finley.js'),
    import('../../data/sky/order.js'),
    import('../../data/sky/opponents/aether.js'),
    import('../../data/sky/opponents/aurora.js'),
    import('../../data/sky/opponents/cirrus.js'),
    import('../../data/sky/opponents/solara.js'),
    import('../../data/sky/opponents/stratus.js'),
    import('../../data/sky/opponents/tempest.js'),
    import('../../data/sky/opponents/zephyr.js')
];

try {
    const [
        characterCatalog,
        typeCatalog,
        ,
        floralOrder,
        ...opponentModules
    ] = await Promise.all(gameDataModules);

    if (characterCatalog.charactersByName.size === 0 ||
        typeCatalog.typesByName.size === 0 ||
        floralOrder.order.length === 0 ||
        opponentModules.some(module => Object.keys(module).length === 0)) {
        throw new Error('The game data catalog is incomplete.');
    }
} catch (error) {
    console.error('Could not load all game data.', error);
    loadingText.textContent = 'Could not load game data. Check the connection and reload.';
    throw error;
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
if (window.location.pathname === '/' ||
    (window.location.pathname.endsWith('/index.html') &&
        !window.location.pathname.endsWith('/pages/index.html'))) {
    destination = `assets/pages/${destination}`;
}
window.location.replace(destination);
