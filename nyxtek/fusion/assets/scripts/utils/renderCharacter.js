import upperCase from './uppercase.js';
import {
    getCardMaxEnhancement,
    getCardMaxLevel,
    getCardStarRanks
} from './cardProgression.js';
import { getCardExperienceForLevel } from '../game/saves.js';
import { getCharacterByName } from '../../data/characters/index.js';
import { typesByName } from '../../data/types/index.js';

const CHARACTER_HEALTH_MULTIPLIER = 0.9;

export default async function renderCharacter(
    name,
    target = document.querySelector('#card-container'),
    {
        level: levelOverride,
        experience: experienceOverride = 0,
        enhancement: enhancementOverride = 0,
        starRanks: starRanksOverride
    } = {}
) {
    if (typeof name !== 'string' || !/^[a-z][a-z0-9-]*$/i.test(name.trim())) {
        throw new TypeError('Character name must be a valid character data filename.');
    }

    const characterName = name.trim().toLowerCase();
    if (!(target instanceof Element)) {
        throw new Error('Could not find a target element for the character card.');
    }

    const character = getCharacterByName(characterName);

    if (!character || typeof character !== 'object') {
        throw new Error(`Character data for "${characterName}" is missing or invalid.`);
    }
    const missingCharacterFields = [
        'charName', 'charType', 'rating', 'value', 'level',
        'damage', 'health', 'special'
    ].filter(field => character[field] === undefined || character[field] === null);
    if (missingCharacterFields.length > 0) {
        throw new Error(
            `Character data for "${characterName}" is missing required fields: ${missingCharacterFields.join(', ')}.`
        );
    }
    if (typeof character.charName !== 'string' ||
        typeof character.charType !== 'string') {
        throw new Error(
            `Character data for "${characterName}" has invalid fields: charName, charType.`
        );
    }

    const missingSpecialFields = ['type', 'charge', 'damage'].filter(
        field => character.special[field] === undefined ||
            character.special[field] === null
    );
    if (missingSpecialFields.length > 0) {
        throw new Error(
            `Special data for "${characterName}" is missing required fields: ${missingSpecialFields.map(field => `special.${field}`).join(', ')}.`
        );
    }

    if (!/^[a-z][a-z0-9_-]*$/i.test(character.charType)) {
        throw new Error(`Character type for "${characterName}" is invalid.`);
    }

    const typeName = character.charType.toLowerCase();
    const enhancementType = character.mainType ?? typeName;
    if (typeof enhancementType !== 'string' ||
        !/^[a-z][a-z0-9-]*$/i.test(enhancementType)) {
        throw new Error(`Enhancement type for "${characterName}" is invalid.`);
    }
    const rankNum = character.rating;
    if (!Number.isSafeInteger(enhancementOverride) ||
        enhancementOverride < 0 ||
        enhancementOverride > getCardMaxEnhancement(characterName)) {
        throw new Error(`Enhancement rank for "${characterName}" is invalid.`);
    }
    const rankValues = ['bronze', 'silver', 'gold'];
    const baseRankIndex = rankValues.indexOf(character.value);
    if (!Number.isInteger(rankNum) || rankNum < 1 || rankNum > 5 ||
        baseRankIndex === -1) {
        throw new Error(`Rank data for "${characterName}" is invalid.`);
    }
    const starRanks = getCardStarRanks(
        characterName,
        enhancementOverride,
        starRanksOverride
    );
    if (!Number.isFinite(character.damage) || !Number.isFinite(character.health)) {
        throw new Error(`Combat stats for "${characterName}" are invalid.`);
    }
    const cardLevel = levelOverride ?? character.level;
    if (!Number.isSafeInteger(cardLevel) || cardLevel < 1 ||
        cardLevel > getCardMaxLevel(characterName)) {
        throw new Error(
            `Card level for "${characterName}" must be between 1 and ${getCardMaxLevel(characterName)}.`
        );
    }
    if (!Number.isSafeInteger(experienceOverride) || experienceOverride < 0 ||
        experienceOverride >= getCardExperienceForLevel(cardLevel)) {
        throw new Error(`Card experience for "${characterName}" is invalid.`);
    }
    const levelMultiplier = 1 + (cardLevel - 1) * 0.05;
    const enhancementMultiplier = 1 + enhancementOverride * 0.125;
    const statMultiplier = levelMultiplier * enhancementMultiplier;
    const damage = Math.round(character.damage * statMultiplier);
    const baseHealth = Math.max(
        1,
        Math.round(character.health * CHARACTER_HEALTH_MULTIPLIER)
    );
    const health = Math.round(baseHealth * statMultiplier);
    const special = character.special;
    const specialType = String(special?.type).toLowerCase();
    const combatType = String(character.mainType ?? character.charType).toLowerCase();
    const specialTypes = [
        'aoe', 'direct', 'rand', 'target', 'scorch',
        'self-heal', 'rand-heal', 'aoe-heal', 'aoe-purify', 'reduce-rand',
        'confuse-target'
    ];
    const specialDataErrors = [];
    if (!special || typeof special !== 'object') {
        specialDataErrors.push('special data is missing');
    } else {
        if (!Number.isInteger(special.charge) ||
            special.charge < 1 || special.charge > 5) {
            specialDataErrors.push('charge must be a whole number from 1 to 5');
        }
        if (!specialTypes.includes(specialType)) {
            specialDataErrors.push(`unsupported special type "${specialType}"`);
        }
        if (['reduce-rand', 'aoe-purify'].includes(specialType) &&
            combatType !== 'light') {
            specialDataErrors.push(`${specialType} requires Light combat type`);
        }
        if (['rand-heal', 'aoe-heal'].includes(specialType) &&
            combatType !== 'nature') {
            specialDataErrors.push(`${specialType} requires Nature combat type`);
        }
        if (specialType === 'self-heal' && combatType !== 'water') {
            specialDataErrors.push('self-heal requires Water combat type');
        }
        if (!Number.isFinite(special.damage)) {
            specialDataErrors.push('special damage must be a number');
        } else if (specialTypes.includes(specialType)) {
            const healingOrReductionTypes = [
                'self-heal', 'rand-heal', 'aoe-heal', 'aoe-purify', 'reduce-rand'
            ];
            const invalidDamage = specialType === 'confuse-target'
                ? special.damage !== 0
                : healingOrReductionTypes.includes(specialType)
                    ? special.damage > 0
                    : special.damage < 0;
            if (invalidDamage) {
                specialDataErrors.push(
                    specialType === 'confuse-target'
                        ? 'confuse-target damage must be 0'
                        : healingOrReductionTypes.includes(specialType)
                            ? `${specialType} damage must be zero or negative`
                            : `${specialType} damage must be zero or positive`
                );
            }
        }
    }
    if (specialDataErrors.length > 0) {
        throw new Error(
            `Special data for "${characterName}" is invalid: ${specialDataErrors.join('; ')}.`
        );
    }
    const specialDamage = Math.round(special.damage * statMultiplier);
    if (!Number.isSafeInteger(damage) || damage < 0 ||
        !Number.isSafeInteger(health) || health < 1 ||
        !Number.isSafeInteger(specialDamage)) {
        throw new RangeError(`Scaled combat stats for "${characterName}" are out of range.`);
    }

    const type = typesByName.get(typeName);

    if (!type || typeof type !== 'object') {
        throw new Error(`Type data for "${typeName}" is missing or invalid.`);
    }
    const missingTypeFields = ['emoji', 'color-empty', 'color-full'].filter(
        field => type[field] === undefined || type[field] === null
    );
    if (missingTypeFields.length > 0) {
        throw new Error(
            `Type data for "${typeName}" is missing required fields: ${missingTypeFields.join(', ')}.`
        );
    }
    if (typeof type.emoji !== 'string' ||
        typeof type['color-empty'] !== 'string' ||
        typeof type['color-full'] !== 'string') {
        throw new Error(
            `Type data for "${typeName}" has invalid fields: emoji, color-empty, color-full.`
        );
    }
    const mainTypeData = typesByName.get(enhancementType.toLowerCase());
    if (!mainTypeData || typeof mainTypeData !== 'object') {
        throw new Error(
            `Combat type data for "${enhancementType.toLowerCase()}" is missing or invalid.`
        );
    }
    const missingCombatTypeFields = ['strength', 'weakness'].filter(
        field => mainTypeData[field] === undefined || mainTypeData[field] === null
    );
    if (missingCombatTypeFields.length > 0) {
        throw new Error(
            `Combat type data for "${enhancementType.toLowerCase()}" is missing required fields: ${missingCombatTypeFields.join(', ')}.`
        );
    }
    if (typeof mainTypeData.strength !== 'string' ||
        typeof mainTypeData.weakness !== 'string') {
        throw new Error(
            `Combat type data for "${enhancementType.toLowerCase()}" has invalid fields: strength, weakness.`
        );
    }

    const card = document.createElement('div');
    const cardStyleType = typeName === 'vine' ? 'nature'
        : typeName === 'deity' ? 'light'
            : typeName === 'cloud' ? 'water'
                : typeName;
    // Keep the real type class for type-specific hooks and add the visual
    // base type class so Deity/Cloud inherit Light/Water card styling.
    card.className = [...new Set([`${typeName}Card`, `${cardStyleType}Card`])].join(' ');
    if (!target.closest('.battle-hand-card, .battle-slot')) {
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `${character.charName} card details`);
    }
    card.dataset.characterName = characterName;
    card.dataset.characterType = typeName;
    card.dataset.mainType = enhancementType.toLowerCase();
    card.dataset.experience = String(experienceOverride);
    card.dataset.level = String(cardLevel);
    card.dataset.enhancement = String(enhancementOverride);
    card.dataset.starRanks = JSON.stringify(starRanks);
    card.dataset.rating = String(rankNum);
    card.dataset.rank = starRanks[0];
    card.dataset.baseDamage = String(character.damage);
    card.dataset.baseHealth = String(baseHealth);
    card.dataset.baseSpecialDamage = String(special.damage);
    card.dataset.typeStrength = mainTypeData.strength;
    card.dataset.typeWeakness = mainTypeData.weakness;
    card.dataset.attackDamage = String(damage);
    card.dataset.currentHealth = String(health);
    card.dataset.maxHealth = String(health);
    card.dataset.specialType = specialType;
    card.dataset.specialName = typeof special.name === 'string' ? special.name : '';
    card.dataset.specialDamage = String(specialDamage);
    card.dataset.specialCharge = String(special.charge);

    const title = document.createElement('p');
    title.className = 'cardText';
    title.textContent = upperCase(character.charName);

    const cardHeader = document.createElement('div');
    cardHeader.className = 'cardHeader';

    const levelBadge = document.createElement('span');
    levelBadge.className = 'cardLevel';
    levelBadge.textContent = `Lv. ${cardLevel}`;
    levelBadge.setAttribute('aria-label', `Level ${cardLevel}`);
    cardHeader.append(title, levelBadge);

    const emoji = document.createElement('p');
    const darkEmojiTypes = ['dark', 'duality_dark', 'duality_light'];
    emoji.className = darkEmojiTypes.includes(typeName)
        ? 'emoji darkEmoji'
        : 'emoji';
    if (typeName === 'duality_dark') {
        emoji.classList.add('dualityDarkEmoji');
    }
    emoji.textContent = type.emoji;

    const rankStars = document.createElement('div');
    rankStars.className = 'rankStars';
    rankStars.setAttribute('role', 'img');
    rankStars.setAttribute(
        'aria-label',
        `${starRanks.map(rank => `${rank} rank`).join(', ')}`
    );

    for (let starIndex = 0; starIndex < rankNum; starIndex += 1) {
        const rank = document.createElement('img');
        rank.src = new URL(
            `../../images/ranks/${starRanks[starIndex]}.png`,
            import.meta.url
        ).href;
        rank.alt = '';
        rank.setAttribute('aria-hidden', 'true');
        rankStars.append(rank);
    }

    const damageStat = createCardStat('damage', damage);
    const healthStat = createCardStat('health', health);
    const chargeBar = createChargeBar(special, type, specialDamage);

    card.append(rankStars, cardHeader, emoji, damageStat, healthStat, chargeBar);
    target.append(card);
    fitCardTitle(title);
    return card;
}

export function fitCardTitle(title) {
    title.style.removeProperty('font-size');
    let fontSize = Number.parseFloat(window.getComputedStyle(title).fontSize);
    for (let attempt = 0; attempt < 8 && title.scrollWidth > title.clientWidth; attempt += 1) {
        fontSize *= title.clientWidth / title.scrollWidth;
        title.style.fontSize = `${fontSize}px`;
    }
}

function createChargeBar(special, type, specialDamage) {
    const specialStat = document.createElement('div');
    specialStat.className = 'specialStat';

    const chargeBar = document.createElement('div');
    chargeBar.className = 'chargeBar';
    chargeBar.setAttribute('role', 'img');
    const specialType = String(special.type).toLowerCase();
    const effectLabel = ['self-heal', 'rand-heal', 'aoe-heal']
        .includes(specialType)
        ? `${Math.abs(specialDamage)} healing`
        : specialType === 'confuse-target'
            ? '50% miss; 50% attacks ally'
        : ['reduce-rand', 'aoe-purify'].includes(specialType)
            ? `${Math.abs(specialDamage)}% damage reduction`
            : `${specialDamage} special damage`;
    chargeBar.setAttribute(
        'aria-label',
        `${special.charge} empty special charge${special.charge === 1 ? '' : 's'}, ${effectLabel}`
    );

    for (let chargeIndex = 0; chargeIndex < special.charge; chargeIndex += 1) {
        const segment = document.createElement('span');
        segment.className = 'chargeSegment';
        segment.style.setProperty('--charge-empty-color', type['color-empty']);
        segment.style.setProperty('--charge-fill-color', type['color-full']);
        chargeBar.append(segment);
    }

    specialStat.append(chargeBar);
    return specialStat;
}

function createCardStat(statName, value) {
    const stat = document.createElement('div');
    stat.className = `cardStat ${statName}Stat`;
    stat.setAttribute('role', 'img');
    stat.setAttribute('aria-label', `${statName}: ${value}`);

    const icon = document.createElement('img');
    icon.src = new URL(`../../images/icons/${statName}.png`, import.meta.url).href;
    icon.alt = '';
    icon.setAttribute('aria-hidden', 'true');

    const number = document.createElement('span');
    number.textContent = String(value);

    stat.append(icon, number);
    return stat;
}
