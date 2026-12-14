import assert from 'node:assert/strict';
import test from 'node:test';
import createHeatwordShareImage from '../src/data/heatwordShareImage.js';

const guesses = [
    { word: 'OXNXS', colors: ['present-warm', 'warm', 'present-hot', 'cold', 'present'] },
    { word: 'STONE', colors: Array(5).fill('exact') }
];

function fakeCanvas(t, blob = new Blob([], { type: 'image/png' })) {
    const letters = [];
    const fills = [];
    const borders = [];
    const context = {
        fillRect() { fills.push(this.fillStyle); },
        strokeRect() { borders.push(this.lineWidth); },
        beginPath() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        fill() { fills.push(this.fillStyle); },
        measureText(text) { return { width: text.length * 8 }; },
        fillText(text) {
            if (/^[A-Z]$/.test(text)) letters.push({ text, color: this.fillStyle, font: this.font });
        }
    };
    const canvas = {
        getContext: () => context,
        toBlob(callback, mimeType) {
            assert.equal(mimeType, 'image/png');
            callback(blob);
        }
    };
    const previousDocument = globalThis.document;
    globalThis.document = { createElement: () => canvas, fonts: { load: async () => [] } };
    t.after(() => {
        if (previousDocument) globalThis.document = previousDocument;
        else delete globalThis.document;
    });
    return { canvas, letters, fills, borders };
}

function shareResult(showLetters, dark) {
    const palette = {
        '--paper': dark ? '#141414' : '#f5f4f0',
        '--heat-present': dark ? '#ffc14d' : '#f2a91d',
        '--heat-near-one': '#e95d3f',
        '--heat-near-five': '#7652a8',
        '--heat-exact': '#4f8158',
        '--heat-far': '#85857e',
        '--heatword-tile-weight': '900',
        '--mono': '"Space Mono", monospace'
    };
    return {
        guesses, maxGuesses: 3, won: true, timeSeconds: 45, puzzleLabel: 'Daily', showLetters,
        theme: { getPropertyValue: (name) => palette[name] ?? '' }
    };
}

test('Heatword share images preserve split colors, theme, and tile borders while controlling letter visibility', async (t) => {
    const { canvas, letters, fills, borders } = fakeCanvas(t);
    const hidden = await createHeatwordShareImage(shareResult(false, false));
    assert.equal(hidden.type, 'image/png');
    assert.equal(canvas.width, 720);
    assert.equal(canvas.height, 396);
    assert.deepEqual(letters, []);
    assert.equal(fills[0], '#f5f4f0');
    assert.deepEqual(fills.slice(3, 8), ['#7652a8', '#f2a91d', '#7652a8', '#e95d3f', '#f2a91d']);
    assert.deepEqual(borders, [3, ...Array(10).fill(1.2)]);

    fills.length = 0;
    await createHeatwordShareImage(shareResult(true, true));
    assert.equal(fills[0], '#141414');
    assert.ok(fills.includes('#ffc14d'));
    assert.equal(letters.map(({ text }) => text).join(''), 'OXNXSSTONE');
    assert.ok(letters.every(({ color, font }) => color === '#fff' && font === '900 48px "Space Mono", monospace'));
});

test('Heatword reports an image encoding failure when the browser supplies no PNG', async (t) => {
    fakeCanvas(t, null);
    await assert.rejects(createHeatwordShareImage(shareResult(false, false)), /Could not encode/);
});
