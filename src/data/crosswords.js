import dailyMiniCrosswords from './dailyMiniCrosswords.js';
import { dailyMidiCrosswords, dailyLargeCrosswords } from './dailyLargerCrosswords.js';

function buildCrossword(title, rows, clues) {
    const size = rows.length;
    const solution = [...rows.join('')];
    const across = [];
    const down = [];
    const numbers = new Map();

    for (let start = 0; start < solution.length; start++) {
        if (solution[start] === '#') continue;
        const column = start % size;
        const startsAcross = (column === 0 || solution[start - 1] === '#') && column < size - 1 && solution[start + 1] !== '#';
        const startsDown = (start < size || solution[start - size] === '#') && start + size < solution.length && solution[start + size] !== '#';
        if (!startsAcross && !startsDown) continue;

        const number = numbers.size + 1;
        numbers.set(start, number);
        for (const [startsHere, direction, step, end, group] of [
            [startsAcross, 'Across', 1, start + size - column, across],
            [startsDown, 'Down', size, solution.length, down],
        ]) {
            if (!startsHere) continue;
            const cells = [];
            for (let index = start; index < end && solution[index] !== '#'; index += step) cells.push(index);
            const answer = cells.map((index) => solution[index]).join('');
            group.push({ number, start, clue: clues[answer], direction, cells });
        }
    }

    return { title, size, solution, numbers, entries: [...across, ...down] };
}

export const dailyCrosswordSizes = {
    mini: { title: 'Mini Crossword', size: 5, screen: 'daily-crossword' },
    midi: { title: 'Midi Crossword', size: 7, screen: 'daily-crossword-midi' },
    large: { title: 'Large Crossword', size: 11, screen: 'daily-crossword-large' },
};

const dailyPuzzles = { mini: dailyMiniCrosswords, midi: dailyMidiCrosswords, large: dailyLargeCrosswords };
const dailyCrosswordIds = Object.fromEntries(Object.entries(dailyPuzzles).map(([size, puzzles]) => [size, Object.keys(puzzles)]));
const dailySalt = 'talhamarwan';
const dayMs = 86_400_000;

async function hashDate(date) {
    const saltedDate = new TextEncoder().encode(`${date}:${dailySalt}`);
    const hash = await globalThis.crypto.subtle.digest('SHA-256', saltedDate);
    return new DataView(hash);
}

export async function getDailyCrosswordId(date, size = 'mini') {
    const day = Math.floor(Date.parse(date) / dayMs);
    const ids = dailyCrosswordIds[size];
    const hashOffset = Object.keys(dailyCrosswordSizes).indexOf(size) * 4;
    const cycleLength = ids.length;
    const cycleStart = Math.floor(day / cycleLength) * cycleLength;
    const parity = Math.abs(day % 2);
    const pool = ids.filter((_, index) => index % 2 === parity);

    // Alternate disjoint pools and hash each date into the remaining puzzles for this cycle.
    // This serves every puzzle once per cycle and avoids repeats across consecutive dates.
    let selected;
    for (let current = cycleStart + parity; current <= day; current += 2) {
        const currentDate = new Date(current * dayMs).toISOString().slice(0, 10);
        const index = (await hashDate(currentDate)).getUint32(hashOffset) % pool.length;
        [selected] = pool.splice(index, 1);
    }
    return selected;
}

export async function getDailyCrosswordIds(date) {
    return Object.fromEntries(await Promise.all(Object.keys(dailyCrosswordSizes).map(async size => [
        size, await getDailyCrosswordId(date, size)
    ])));
}

export const crosswords = {
    ...Object.fromEntries(Object.entries(dailyPuzzles).flatMap(([size, puzzles]) =>
        Object.entries(puzzles).map(([id, { rows, clues }]) => [
            id, buildCrossword(dailyCrosswordSizes[size].title, rows, clues),
        ]))),
    'mini-crossword': buildCrossword('Mini Crossword', ['CAT##', 'ORE##', 'WENCH', '##EGO', '##TIE'], {
        CAT: 'Pet that might purr on your lap',
        ORE: 'Rock mined for its metal',
        WENCH: 'Old-fashioned word for a young woman',
        EGO: 'Sense of self-importance',
        TIE: 'Result when both teams finish level',
        COW: 'Animal in a herd that says “moo”',
        ARE: 'You ___ here (map label)',
        TENET: 'A principle or belief',
        CGI: 'Computer imagery in a movie, briefly',
        HOE: 'Garden tool with a flat blade',
    }),
    'midi-crossword': buildCrossword('Midi Crossword', [
        'TRAIL#V',
        '#O##A#O',
        'JOURNEY',
        '#T##T#A',
        '##M#E#G',
        'PRAIRIE',
        '##P#N##',
    ], {
        TRAIL: 'Marked path for hikers',
        JOURNEY: 'Travel from one place to another',
        PRAIRIE: 'Broad North American grassland',
        ROOT: 'Part of a plant that anchors it in soil',
        LANTERN: 'Portable light with a protective case',
        VOYAGE: 'Long trip by sea',
        MAP: 'Foldout guide to roads and landmarks',
    }),
    'large-crossword': buildCrossword('Large Crossword', [
        '#####T###W#',
        'EXPLORATION',
        'L#R##O#R#O#',
        'MEADOW#O#D#',
        '##I##E#U#L#',
        '#TRAIL#TOAD',
        '##I######N#',
        '#CEDAR#TIDE',
        '#O#A#O#E##L',
        '#A#W#P#ROCK',
        '#LANTERN###',
    ], {
        EXPLORATION: 'Travel undertaken to discover unfamiliar places',
        MEADOW: 'Grassland often dotted with wildflowers',
        TRAIL: 'Route marked with blazes on trees',
        TOAD: 'Amphibian with bumpy skin',
        CEDAR: 'Tree whose fragrant wood is used in closets',
        TIDE: 'Regular rise and fall of the sea',
        ROCK: 'A boulder or pebble, for example',
        LANTERN: 'What a camper might hang from a tent pole for light',
        TROWEL: 'Small hand tool for transplanting seedlings',
        WOODLAND: 'Area covered with trees',
        ELM: 'Tree with namesake streets in many towns',
        PRAIRIE: 'Habitat of the bison and the prairie dog',
        TROUT: 'Freshwater fish that may be rainbow or brook',
        COAL: 'Fuel that gives a miner a black smudge',
        DAWN: 'First light of the day',
        ROPE: 'Cord thick enough to use for climbing',
        TERN: 'Seabird whose Arctic species makes an epic migration',
        ELK: 'Large deer with a bugling call',
    }),
};
