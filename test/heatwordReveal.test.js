import assert from 'node:assert/strict';
import test from 'node:test';
import { heatwordRevealDurationMs, heatwordRevealSettleMs, heatwordRevealStepMs, scheduleHeatwordReveal } from '../src/data/heatword.js';

test('Heatword reveals the five letters in order and unlocks after the last tile animates', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const revealed = [];
    let completed = false;
    scheduleHeatwordReveal(5, count => revealed.push(count), () => { completed = true; });

    assert.ok(heatwordRevealStepMs < heatwordRevealDurationMs / 2);
    t.mock.timers.tick(heatwordRevealDurationMs + heatwordRevealSettleMs - 1);
    assert.deepEqual(revealed, []);
    t.mock.timers.tick(1);
    assert.deepEqual(revealed, [1]);
    assert.equal(completed, false);
    for (let count = 2; count <= 5; count++) {
        t.mock.timers.tick(heatwordRevealStepMs);
        assert.deepEqual(revealed, Array.from({ length: count }, (_, index) => index + 1));
        assert.equal(completed, count === 5);
    }
});

test('Leaving Heatword cancels the remaining tile reveals and completion callback', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const revealed = [];
    let completed = false;
    const cancel = scheduleHeatwordReveal(5, count => revealed.push(count), () => { completed = true; });

    t.mock.timers.tick(heatwordRevealDurationMs + heatwordRevealSettleMs);
    cancel();
    t.mock.timers.tick(heatwordRevealStepMs * 5);
    assert.deepEqual(revealed, [1]);
    assert.equal(completed, false);
});
