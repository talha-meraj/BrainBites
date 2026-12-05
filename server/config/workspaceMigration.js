import { Feedback } from '../models/Feedback.js';
import { Puzzle } from '../models/Puzzle.js';
import Score from '../models/Score.js';

export default async function migrateWorkspaceRecords() {
    // The workspace branch used these same collections with different field names.
    await Promise.all([
        Puzzle.collection.updateMany(
            { creatorId: { $exists: false }, owner: { $type: 'objectId' } },
            [{ $set: {
                creatorId: { $toString: '$owner' },
                description: { $ifNull: ['$instructions', ''] },
                status: { $cond: ['$published', 'Published', 'Draft'] },
                type: 'Word Games', level: 'Easy', plays: 0
            } }]
        ),
        Feedback.collection.updateMany(
            { puzzleId: { $exists: false }, puzzle: { $type: 'objectId' } },
            [{ $set: { puzzleId: '$puzzle', userId: { $toString: '$author' }, done: { $ifNull: ['$reviewed', false] } } }]
        ),
        Score.collection.updateMany(
            { userId: { $exists: false }, player: { $type: 'objectId' } },
            [{ $set: {
                userId: { $toString: '$player' },
                puzzleId: { $toString: '$puzzle' },
                category: 'word', completed: false
            } }]
        )
    ]);

    const indexes = await Score.collection.indexes();
    const legacyIndex = indexes.find(index => index.name === 'reference_1' && index.key.reference === 1 && index.unique && !index.sparse);
    // Install the sparse index before removing the earlier index, so imported
    // references stay unique and gameplay records need no import reference.
    if (legacyIndex && indexes.some(index => index.name === 'score_reference_unique')) {
        try {
            await Score.collection.dropIndex(legacyIndex.name);
        } catch (error) {
            if (error.codeName !== 'IndexNotFound') throw error;
        }
    }
}
