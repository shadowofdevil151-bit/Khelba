import { randomInt } from "node:crypto";

export const createBotAnswerPlan = (questionCount, getRandomInt = randomInt) => {
    if (!Number.isSafeInteger(questionCount) || questionCount < 1) {
        throw new TypeError("Bot answer plan requires a positive question count.");
    }

    const accuracyRoll = getRandomInt(0, 100);
    const accuracy = accuracyRoll < 10
        ? 0.5
        : accuracyRoll < 30
            ? 0.6
            : accuracyRoll < 70
                ? 0.7
                : accuracyRoll < 90
                    ? 0.8
                    : 0.9;
    const correctCount = Math.max(1, Math.round(questionCount * accuracy));
    const questionIndexes = Array.from({ length: questionCount }, (_, index) => index);
    for (let index = questionIndexes.length - 1; index > 0; index -= 1) {
        const swapIndex = getRandomInt(0, index + 1);
        [questionIndexes[index], questionIndexes[swapIndex]] =
            [questionIndexes[swapIndex], questionIndexes[index]];
    }

    return questionIndexes.slice(0, correctCount).sort((left, right) => left - right);
};
