import { createHmac } from 'node:crypto';

const dailySalt = 'TalhaMarwan';

const dailyWords = [
    'ACORN', 'ALERT', 'AMBER', 'APPLE', 'BLEND', 'BRAVE', 'CEDAR', 'CHARM', 'COAST', 'CRANE',
    'DANCE', 'DELTA', 'EMBER', 'FLARE', 'FLOOD', 'FROST', 'GRAIN', 'GROVE', 'HAZEL', 'HONEY',
    'IVORY', 'LEMON', 'MAPLE', 'NORTH', 'OLIVE', 'OPERA', 'PEARL', 'PIANO', 'QUIET', 'RAVEN',
    'RIVER', 'SHORE', 'SOLAR', 'TRAIL', 'WHEAT'
];

export default function heatwordAnswer(date, secret) {
    const day = Math.floor(Date.parse(date) / 86_400_000);
    // Alternating between disjoint pools prevents back-to-back repeats.
    const parity = Math.abs(day % 2);
    const pool = dailyWords.filter((_, index) => index % 2 === parity);
    const hash = createHmac('sha256', secret).update(`${dailySalt}:${date}`).digest();
    return pool[hash.readUInt32BE(0) % pool.length];
}
