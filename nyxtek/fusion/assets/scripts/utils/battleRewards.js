export function createBattleRewardCalculator(stageData, getOpponentData) {
    if (!stageData || typeof stageData !== 'object' ||
        typeof getOpponentData !== 'function') {
        throw new TypeError('Battle reward data is invalid.');
    }

    const stageProgression = Object.keys(stageData);

    function getConfiguredReward(stageId, opponentId, difficulty, rewardType) {
        const reward = getOpponentData(stageId, opponentId)?.[difficulty];
        const amount = reward?.[rewardType];
        if (!Number.isSafeInteger(amount) || amount < 0) {
            throw new Error(`The ${difficulty} ${rewardType} reward for "${opponentId}" is invalid.`);
        }
        return amount;
    }

    function getMedianReward(rewardValues) {
        const sortedValues = [...rewardValues].sort((left, right) => left - right);
        if (sortedValues.length === 0) {
            throw new Error('Cannot calculate a reward median without values.');
        }

        const middleIndex = Math.floor(sortedValues.length / 2);
        return sortedValues.length % 2 === 0
            ? Math.ceil((sortedValues[middleIndex - 1] + sortedValues[middleIndex]) / 2)
            : sortedValues[middleIndex];
    }

    function getEasyReward(stageId, opponentId, rewardType) {
        const stageIndex = stageProgression.indexOf(stageId);
        const currentStage = stageData[stageId];
        if (stageIndex === -1 || !currentStage) {
            throw new Error('Cannot calculate rewards for an unknown battle.');
        }
        const opponentIndex = currentStage.order.indexOf(opponentId);
        if (opponentIndex === -1) {
            throw new Error('Cannot calculate rewards for an unknown battle.');
        }

        const startingReward = stageIndex === 0
            ? getMedianReward(currentStage.order.map(id =>
                getConfiguredReward(stageId, id, 'normal', rewardType)
            ))
            : getMedianReward(stageData[stageProgression[stageIndex - 1]].order.map(id =>
                getBattleReward(
                    stageProgression[stageIndex - 1],
                    id,
                    'normal',
                    rewardType
                )
            ));
        let reward = startingReward;
        for (let index = 0; index < opponentIndex; index += 1) {
            reward = Math.ceil(reward * 1.2);
        }
        return reward;
    }

    function getBattleReward(stageId, opponentId, difficulty, rewardType) {
        switch (difficulty) {
            case 'easy':
                return getEasyReward(stageId, opponentId, rewardType);
            case 'normal':
                return Math.ceil(getEasyReward(stageId, opponentId, rewardType) * 1.4);
            case 'hard':
                return Math.ceil(
                    getBattleReward(stageId, opponentId, 'normal', rewardType) * 1.7
                );
            case 'erect':
                return getConfiguredReward(stageId, opponentId, 'erect', rewardType);
            case 'nightmare':
                return Math.ceil(
                    getConfiguredReward(stageId, opponentId, 'erect', rewardType) * 1.4
                );
            default:
                throw new TypeError(`Unknown battle difficulty: "${difficulty}".`);
        }
    }

    return getBattleReward;
}
