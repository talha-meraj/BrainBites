import Score from '../models/Score.js';
import User from '../models/User.js';

export const rankedScore = { verified: true, completed: true, flagged: { $ne: true } };
export const scoreCategories = ['overall', 'word', 'crossword', 'heatword'];

const scoreAccumulator = Object.fromEntries(scoreCategories.map((category) => [category, {
    $sum: category === 'overall' ? '$points' : { $cond: [{ $eq: ['$category', category] }, '$points', 0] }
}]));
const dayMs = 86_400_000;

function toStats(row = {}, day = Math.floor(Date.now() / dayMs)) {
    const dates = (row.dates ?? []).filter(Boolean).sort();
    let longestStreak = 0;
    let streak = 0;
    let previousDay = -Infinity;
    for (const date of dates) {
        const day = Date.parse(date) / dayMs;
        streak = day === previousDay + 1 ? streak + 1 : 1;
        longestStreak = Math.max(longestStreak, streak);
        previousDay = day;
    }
    return {
        userId: row._id,
        username: row.username,
        completedCount: row.completedCount ?? 0,
        currentStreak: previousDay >= day - 1 ? streak : 0,
        longestStreak,
        lastPlayedDate: dates.at(-1) ?? null,
        bestTimeSeconds: row.bestTimeSeconds ?? null,
        scores: Object.fromEntries(scoreCategories.map((category) => [category, row[category] ?? 0]))
    };
}

function groupScores(match) {
    return [{ $match: { ...rankedScore, ...match } }, { $group: {
        _id: '$userId',
        completedCount: { $sum: 1 },
        bestTimeSeconds: { $min: '$timeSeconds' },
        dates: { $addToSet: '$challengeDate' },
        ...scoreAccumulator
    } }];
}

export async function rankedStatsFor(user, localDate) {
    const [row] = await Score.aggregate(groupScores({ userId: user.id }));
    return toStats({ ...row, _id: user.id, username: user.username }, localDate && Date.parse(localDate) / dayMs);
}

export async function rankedLeaderboard(category, limit) {
    const rows = await Score.aggregate([
        ...groupScores(),
        { $match: { [category]: { $gt: 0 } } },
        { $set: { accountId: { $convert: { input: '$_id', to: 'objectId', onError: null } } } },
        { $lookup: { from: User.collection.name, localField: 'accountId', foreignField: '_id',
            pipeline: [{ $match: { active: true } }, { $project: { username: 1 } }], as: 'account' } },
        { $unwind: '$account' },
        { $set: { username: '$account.username' } },
        { $sort: { [category]: -1, username: 1, _id: 1 } },
        { $limit: limit }
    ]);
    return rows.map((row) => toStats(row));
}
