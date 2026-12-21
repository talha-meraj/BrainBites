"""Generate original, interconnected puzzles from commercially reusable lexicons.

Usage: python scripts/generate_crosswords.py WORDNET_ZIP CWL_DICT OUTPUT_JSON
WordNet 3.0: https://wordnet.princeton.edu/license-and-commercial-use
Crossword Nexus: https://github.com/Crossword-Nexus/collaborative-word-list
"""

import argparse
from collections import Counter, defaultdict, deque
from functools import lru_cache
from itertools import product
import json
import math
from pathlib import Path
import random
import re
import time
from zipfile import ZipFile


SENSITIVE = re.compile(
    r'\b(?:sexual\w*|sex|porn\w*|rape\w*|rapist|genital\w*|penis|vagina|'
    r'prostitut\w*|obscene|vulgar|derogatory|offensive|slur|'
    r'cocaine|heroin|marijuana|narcotic\w*|suicide|incest|masturbat\w*|'
    r'fuck\w*|shit\w*|bitch\w*|asshole\w*|cunt\w*|nigger\w*|'
    r'homosexual\w*|racist\w*|racial\w*|negro\w*)\b', re.I
)
WORD = re.compile(r'[A-Z]{3,11}')

# Original, concise clues for frequently used answers and potentially ambiguous senses.
CLUE_OVERRIDES = {
    'ACT': 'Perform a role on stage',
    'ADD': 'Combine numbers to find a total',
    'AGE': 'Number of years since birth',
    'AGO': 'Two weeks ___ (in the past)',
    'ALL': 'Every single one',
    'ALSO': 'In addition',
    'AMP': 'Unit of electric current, for short',
    'ANSWER': 'Response to a question',
    'ARC': 'Curved part of a circle',
    'ARM': 'Limb between the shoulder and hand',
    'AROMA': 'A pleasant or distinctive smell',
    'ASK': 'Pose a question',
    'ASS': 'Donkey',
    'ATTENTION': 'What a teacher hopes to capture',
    'AWAY': 'At a distance from here',
    'BACK': 'Opposite of front',
    'BAD': 'Opposite of good',
    'BEGIN': 'Start',
    'BELIEVE': 'Accept something as true',
    'BEER': 'Beverage brewed from grain and hops',
    'BOY': 'Young male child',
    'BUS': 'Vehicle that carries many passengers on a route',
    'BUT': 'Conjunction introducing a contrast',
    'CINEMA': 'Place where movies are shown',
    'CODE': 'System of symbols or instructions',
    'COME': 'Move toward the speaker',
    'CONTAIN': 'Hold something within its boundaries',
    'CONTROL': 'Direct or regulate how something operates',
    'COUNTRY': 'Nation with its own government',
    'CRY': 'Shed tears',
    'CUT': 'Separate with scissors, perhaps',
    'DAD': 'Father, familiarly',
    'DAILY': 'Happening every day',
    'DAY': 'A period of 24 hours',
    'DIE': 'Cube rolled in a board game',
    'DOG': 'Canine household pet',
    'DRY': 'Free of moisture',
    'EAR': 'Organ used for hearing',
    'EAT': 'Consume a meal',
    'EGO': 'A person’s sense of self-importance',
    'ELEPHANT': 'Large mammal with a trunk',
    'END': 'Final part of a story',
    'ERA': 'A distinct period in history',
    'EVEN': 'Divisible by two without a remainder',
    'EXPECT': 'Anticipate that something will happen',
    'EXPOSE': 'Reveal something previously hidden',
    'EYE': 'Organ of sight',
    'FAR': 'A long way away',
    'FAT': 'A nutrient found in oils and butter',
    'FAULT': 'Mistake or defect',
    'FIND': 'Discover something that was lost',
    'FREE': 'Available at no cost',
    'FUR': 'Soft coat of a mammal',
    'GET': 'Receive or obtain',
    'GIVE': 'Hand something to another person',
    'GLOW': 'Shine with a steady light',
    'GOVERNMENT': 'Body that administers a nation or region',
    'GROUP': 'Collection of people or things',
    'GURU': 'An expert or spiritual teacher',
    'HAVE': 'Possess',
    'HERO': 'Person admired for brave deeds',
    'HUMAN': 'A member of our species',
    'ICE': 'Frozen water',
    'ILLUSTRATE': 'Explain by using an example or picture',
    'IMP': 'Mischievous little creature of folklore',
    'INCLUDE': 'Contain as part of a whole',
    'INFORMATION': 'Facts or details about a subject',
    'INTELLIGENT': 'Able to learn and reason well',
    'INVESTIGATE': 'Examine closely to discover the facts',
    'KNEE': 'Joint between the thigh and lower leg',
    'KNOW': 'Be certain of a fact',
    'LET': 'Allow',
    'LIE': 'Tell an untruth',
    'LIP': 'Edge of the mouth',
    'MAKE': 'Create or produce',
    'MAN': 'Adult male person',
    'MPH': 'Speedometer units, for short',
    'NAG': 'Repeatedly bother someone with complaints',
    'NEW': 'Recently made or discovered',
    'NOT': 'Word used to reverse the meaning of a statement',
    'NOW': 'At the present moment',
    'OFF': 'Switch setting opposite ON',
    'OIL': 'Liquid used for frying or lubricating machinery',
    'OLD': 'Having existed for a long time',
    'ONE': 'Number before two',
    'ONLY': 'Exclusively',
    'PARTS': 'Pieces that make up a whole',
    'PAY': 'Hand over money for a purchase',
    'PERSON': 'Individual human being',
    'PERSONALITY': 'Distinctive character of an individual',
    'PRESENT': 'Gift wrapped for a birthday',
    'PROCESS': 'Series of steps toward a result',
    'PROVIDE': 'Supply what is needed',
    'PUT': 'Place something in a particular spot',
    'RBI': 'Baseball stat for runs driven in, briefly',
    'RUN': 'Move faster than a walk',
    'SAY': 'Express aloud',
    'SEA': 'Large expanse of salt water',
    'SEE': 'Perceive with your eyes',
    'SEEM': 'Appear to be',
    'SENSE': 'Ability to perceive, such as hearing or touch',
    'SET': 'Collection of matching items',
    'SHY': 'Timid around other people',
    'SIT': 'Take a seat',
    'SPEAK': 'Say words aloud',
    'SPY': 'Secret agent',
    'STATE': 'Territorial division such as Texas',
    'STREET': 'Road through a town or city',
    'SUM': 'Result of adding numbers',
    'TAKE': 'Pick up or carry away',
    'TALK': 'Have a conversation',
    'TELL': 'Relate a story',
    'THEN': 'At that time or afterward',
    'TIME': 'What a clock measures',
    'TOO': 'As well, or excessively',
    'TOOTHPASTE': 'Minty product squeezed onto a toothbrush',
    'TRY': 'Make an attempt',
    'TWO': 'Number of wheels on a bicycle',
    'USE': 'Put into service',
    'VERY': 'Extremely',
    'WAY': 'Method of doing something',
    'WRITER': 'Author of books, articles or stories',
    'YEAR': 'A period of twelve months',
    'YES': 'Affirmative reply',
    'YET': 'Up to this moment',
}


def load_words(wordnet_path, wordlist_path):
    scores = {}
    for line in Path(wordlist_path).read_text(encoding='utf-8').splitlines():
        word, _, score = line.rpartition(';')
        if WORD.fullmatch(word) and score.isdigit() and int(score) >= 55:
            scores[word] = int(score)

    senses = defaultdict(dict)
    with ZipFile(wordnet_path) as archive:
        for line in archive.read('wordnet/index.sense').decode().splitlines():
            key, offset, rank, frequency = line.split()
            lemma, details = key.split('%', 1)
            word = lemma.upper()
            if word in scores:
                senses[word][(details[0], offset)] = (int(rank), int(frequency))

        candidates = defaultdict(list)
        for part, kind in [('noun', '1'), ('verb', '2'), ('adj', '3'), ('adv', '4')]:
            for line in archive.read(f'wordnet/data.{part}').decode().splitlines():
                if not line or not line[0].isdigit() or '|' not in line:
                    continue
                fields, gloss = line.split('|', 1)
                fields = fields.split()
                offset, _, pos, count = fields[:4]
                clue = gloss.split('; "', 1)[0].strip().rstrip(';')
                if not 8 <= len(clue) <= 120 or SENSITIVE.search(clue):
                    continue
                clue = clue[0].upper() + clue[1:]
                for index in range(int(count, 16)):
                    lemma = fields[4 + index * 2]
                    word = lemma.upper()
                    if lemma != lemma.lower() or word not in senses or SENSITIVE.search(word):
                        continue
                    rank, frequency = senses[word].get(('5' if pos == 's' else kind, offset), (0, 0))
                    if not rank or re.search(r'\b' + re.escape(lemma) + r'\w*\b', clue, re.I):
                        continue
                    candidates[word].append((frequency, -rank, -len(clue), clue))

    words = {}
    for word, options in candidates.items():
        frequency, _, _, clue = max(options)
        total_frequency = sum(value[1] for value in senses[word].values())
        if frequency == 0 or total_frequency == 0:
            continue
        quality = scores[word] / 10 + 2 * math.log1p(total_frequency)
        words[word] = (clue, quality)
    return words


def slots_for(mask, size):
    slots = []
    for step in (1, size):
        for line in range(size):
            cells = [line * size + i if step == 1 else i * size + line for i in range(size)]
            run = []
            for cell in cells + [-1]:
                if cell >= 0 and mask[cell] != '#':
                    run.append(cell)
                elif run:
                    if len(run) < 3:
                        return None
                    slots.append(tuple(run))
                    run = []
    return slots


def connected(mask, size):
    open_cells = {i for i, cell in enumerate(mask) if cell != '#'}
    if not open_cells:
        return False
    seen = {min(open_cells)}
    queue = list(seen)
    for cell in queue:
        row, col = divmod(cell, size)
        for nr, nc in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
            other = nr * size + nc
            if 0 <= nr < size and 0 <= nc < size and other in open_cells and other not in seen:
                seen.add(other)
                queue.append(other)
    return seen == open_cells


def mini_masks():
    """Enumerate connected 5x5 layouts with every letter crossed by two answers."""
    row_patterns = [''.join(row) for row in product('.#', repeat=5)
                    if all(len(run) >= 3 for run in ''.join(row).split('#') if run)]
    masks = []
    for rows in product(row_patterns, repeat=5):
        if '#####' in rows or any(all(cell == '#' for cell in col) for col in zip(*rows)):
            continue
        mask = ''.join(rows)
        if 17 <= mask.count('.') <= 21 and slots_for(mask, 5) and connected(mask, 5):
            masks.append(mask)
    return masks


class Dictionary:
    def __init__(self, lexicon):
        self.words = defaultdict(list)
        self.quality = {}
        for word, (_, quality) in lexicon.items():
            self.words[len(word)].append(word)
            self.quality[word] = quality
        self.masks = {}
        self.full = {}
        for length, words in self.words.items():
            words.sort(key=lambda word: (-self.quality[word], word))
            self.full[length] = (1 << len(words)) - 1
            position_masks = [[0] * 26 for _ in range(length)]
            for index, word in enumerate(words):
                bit = 1 << index
                for position, letter in enumerate(word):
                    position_masks[position][ord(letter) - 65] |= bit
            self.masks[length] = position_masks

    @lru_cache(maxsize=100_000)
    def letters(self, length, position, domain):
        return sum(1 << index for index, mask in enumerate(self.masks[length][position]) if mask & domain)

    @lru_cache(maxsize=50_000)
    def matching(self, length, position, letters):
        domain = 0
        while letters:
            bit = letters & -letters
            domain |= self.masks[length][position][bit.bit_length() - 1]
            letters ^= bit
        return domain


def solve(mask, size, dictionary, usage, rng, limit):
    slots = slots_for(mask, size)
    lengths = [len(slot) for slot in slots]
    occupants = defaultdict(list)
    for slot, cells in enumerate(slots):
        for position, cell in enumerate(cells):
            occupants[cell].append((slot, position))
    edges = [[] for _ in slots]
    for ((a, ap), (b, bp)) in occupants.values():
        edges[a].append((b, ap, bp))
        edges[b].append((a, bp, ap))
    peers = [[other for other, length in enumerate(lengths) if length == lengths[index] and other != index]
             for index in range(len(slots))]

    def propagate(domains, changed):
        queue = deque(changed)
        while queue:
            slot = queue.popleft()
            domain = domains[slot]
            if not domain:
                return False
            if domain.bit_count() == 1:
                for peer in peers[slot]:
                    current = domains[peer]
                    if current & domain:
                        domains[peer] = current & ~domain
                        if not domains[peer]:
                            return False
                        queue.append(peer)
            for other, position, other_position in edges[slot]:
                letters = dictionary.letters(lengths[slot], position, domain)
                current = domains[other]
                revised = current & dictionary.matching(lengths[other], other_position, letters)
                if revised != current:
                    if not revised:
                        return False
                    domains[other] = revised
                    queue.append(other)
        return True

    nodes = 0

    def search(domains):
        nonlocal nodes
        if nodes > limit:
            return None
        pending = [i for i, domain in enumerate(domains) if domain.bit_count() > 1]
        if not pending:
            return domains
        slot = min(pending, key=lambda i: (domains[i].bit_count(), -lengths[i]))
        options = []
        domain = domains[slot]
        words = dictionary.words[lengths[slot]]
        while domain:
            bit = domain & -domain
            word = words[bit.bit_length() - 1]
            score = dictionary.quality[word] - 1.5 * math.log1p(usage[word]) + rng.uniform(0, 11)
            options.append((score, bit))
            domain ^= bit
        options.sort(reverse=True)
        for _, bit in options:
            nodes += 1
            if nodes > limit:
                break
            next_domains = domains.copy()
            next_domains[slot] = bit
            if propagate(next_domains, [slot]):
                result = search(next_domains)
                if result is not None:
                    return result
        return None

    domains = [dictionary.full[length] for length in lengths]
    if not propagate(domains, range(len(slots))):
        return None
    result = search(domains)
    if result is None:
        return None
    words = [dictionary.words[length][domain.bit_length() - 1] for length, domain in zip(lengths, result)]
    grid = list(mask)
    for slot, word in zip(slots, words):
        for cell, letter in zip(slot, word):
            grid[cell] = letter
    return [''.join(grid[i:i + size]) for i in range(0, len(grid), size)], words


def interlock(size, dictionary, usage, rng):
    """Place words through existing letters, checking every contact as we go."""
    grid = ['#'] * (size * size)
    directions = [0] * len(grid)
    words = set()
    placed = [0, 0]

    def choose_word(length, domain, sample_size=12):
        if not domain:
            return None
        entries = dictionary.words[length]
        choices = []
        # Sample throughout the matching set as well as among the highest scoring entries.
        remaining = domain
        while remaining and len(choices) < sample_size:
            bit = remaining & -remaining
            remaining ^= bit
            word = entries[bit.bit_length() - 1]
            if word not in words:
                choices.append(word)
        if remaining:
            candidates = []
            while remaining:
                bit = remaining & -remaining
                remaining ^= bit
                word = entries[bit.bit_length() - 1]
                if word not in words:
                    candidates.append(word)
            choices.extend(rng.sample(candidates, min(sample_size, len(candidates))))
        if not choices:
            return None
        return max(choices, key=lambda word: dictionary.quality[word] - 2.1 * math.sqrt(usage[word]) + rng.uniform(0, 10))

    def place(word, cells, direction):
        for cell, letter in zip(cells, word):
            grid[cell] = letter
            directions[cell] |= 1 << direction
        words.add(word)
        placed[direction] += 1

    first_length = rng.randint(max(4, size - 3), size)
    first = choose_word(first_length, dictionary.full[first_length], 30)
    direction = rng.randrange(2)
    start = rng.randrange(size - first_length + 1)
    line = rng.choice([size // 2 - 1, size // 2, size // 2 + 1])
    cells = [line * size + i if direction == 0 else i * size + line for i in range(start, start + first_length)]
    place(first, cells, direction)

    while True:
        proposals = []
        for direction in (0, 1):
            own_bit = 1 << direction
            for line in range(size):
                cells = [line * size + i if direction == 0 else i * size + line for i in range(size)]
                viable = []
                for position, cell in enumerate(cells):
                    if grid[cell] != '#':
                        viable.append(not directions[cell] & own_bit)
                        continue
                    perpendicular = size if direction == 0 else 1
                    viable.append((line == 0 or grid[cell - perpendicular] == '#') and
                                  (line == size - 1 or grid[cell + perpendicular] == '#'))
                for start in range(size - 2):
                    if start and grid[cells[start - 1]] != '#':
                        continue
                    crossing = []
                    for end in range(start, size):
                        if not viable[end]:
                            break
                        letter = grid[cells[end]]
                        if letter != '#':
                            crossing.append((end - start, ord(letter) - 65))
                        length = end - start + 1
                        if length < 3 or not crossing or len(crossing) == length:
                            continue
                        if end + 1 < size and grid[cells[end + 1]] != '#':
                            continue
                        domain = dictionary.full[length]
                        for position, letter_index in crossing:
                            domain &= dictionary.masks[length][position][letter_index]
                        if not domain:
                            continue
                        score = 5 * len(crossing) + 0.7 * length + rng.uniform(0, 5)
                        score -= 1.5 * max(0, placed[direction] - placed[1 - direction])
                        proposals.append((score, direction, cells[start:end + 1], domain))
        if not proposals:
            break
        proposals.sort(key=lambda proposal: proposal[0], reverse=True)
        choice = None
        for score, direction, cells, domain in proposals[:30]:
            word = choose_word(len(cells), domain)
            if word is None:
                continue
            score += dictionary.quality[word] * 0.2 - math.sqrt(usage[word])
            if choice is None or score > choice[0]:
                choice = (score, word, cells, direction)
        if choice is None:
            break
        _, word, cells, direction = choice
        place(word, cells, direction)

    filled = sum(cell != '#' for cell in grid)
    intersections = directions.count(3)
    minimum_words, minimum_cells, minimum_intersections = {7: (8, 27, 8), 11: (13, 70, 20)}[size]
    if len(words) < minimum_words or filled < minimum_cells or intersections < minimum_intersections:
        return None
    if abs(placed[0] - placed[1]) > 4 or min(placed) < minimum_words // 3:
        return None
    used_cells = [divmod(i, size) for i, cell in enumerate(grid) if cell != '#']
    if any(max(coords) - min(coords) < size - 2 for coords in zip(*used_cells)):
        return None
    return [''.join(grid[i:i + size]) for i in range(0, len(grid), size)], sorted(words)


def generate(size, count, dictionary, lexicon, rng, previous=(), known_clues=None):
    puzzles = []
    usage = Counter()
    layouts = Counter()
    seen_answers = set()
    seen_grids = set()
    known_clues = known_clues or {}
    for rows in previous:
        grid = ''.join(rows)
        answers = grid_answers(rows)
        seen_grids.add(grid)
        seen_answers.add(tuple(sorted(answers)))
        usage.update(answers)
        layouts[re.sub('[A-Z]', '.', grid)] += 1
    masks = mini_masks() if size == 5 else []
    # Compact layouts fill quickly and retain the Mini's fully checked grid.
    weights = [(1.8 if mask == mask[::-1] else 1) * 2 ** (21 - mask.count('.')) for mask in masks]
    attempts = 0
    start = time.monotonic()
    while len(puzzles) < count:
        attempts += 1
        if size == 5:
            mask = rng.choices(masks, weights=weights, k=1)[0]
            if layouts[mask] > max(35, (len(previous) + len(puzzles)) // 5):
                continue
            result = solve(mask, size, dictionary, usage, rng, limit=180)
        else:
            result = interlock(size, dictionary, usage, rng)
        if result is None:
            continue
        rows, words = result
        grid = ''.join(rows)
        mask = ''.join('#' if letter == '#' else '.' for letter in grid)
        answer_set = tuple(sorted(words))
        if grid in seen_grids or answer_set in seen_answers:
            continue
        clues = [CLUE_OVERRIDES.get(word, known_clues.get(word, lexicon[word][0])) for word in words]
        if len(set(clues)) != len(words):
            continue
        seen_grids.add(grid)
        seen_answers.add(answer_set)
        usage.update(words)
        layouts[mask] += 1
        puzzles.append(rows)
        if len(puzzles) % 10 == 0 or len(puzzles) == count:
            print(f'{size}x{size}: {len(puzzles)}/{count} after {attempts} attempts, {time.monotonic() - start:.1f}s, {len(layouts)} layouts', flush=True)
    return puzzles, {word: known_clues.get(word, lexicon[word][0]) for word in sorted(usage)}


def grid_answers(rows):
    columns = [''.join(column) for column in zip(*rows)]
    return {word for line in rows + columns for word in line.split('#') if len(word) > 1}


def order_puzzles(puzzles, previous=None):
    """Spread layouts and answers across the calendar while preserving each grid."""
    pending = [(rows, re.sub('[A-Z]', '.', ''.join(rows)), grid_answers(rows)) for rows in puzzles]
    masks = Counter(mask for _, mask, _ in pending)
    ordered = []
    previous_mask = re.sub('[A-Z]', '.', ''.join(previous)) if previous else None
    previous_answers = grid_answers(previous) if previous else set()
    while pending:
        index = min(range(len(pending)), key=lambda i: (
            pending[i][1] == previous_mask,
            -masks[pending[i][1]],
            len(pending[i][2] & previous_answers),
            i,
        ))
        rows, previous_mask, previous_answers = pending.pop(index)
        masks[previous_mask] -= 1
        ordered.append(rows)
    return ordered


def write_pool(output, path):
    """Store a shared clue dictionary and a reviewable line per unique puzzle."""
    clues = dict(sorted((word, CLUE_OVERRIDES.get(word, clue)) for word, clue in output['clues'].items()))
    lines = ['{', '  "clues": {']
    lines.extend('    ' + json.dumps(word) + ': ' + json.dumps(clue, ensure_ascii=False) + (',' if index < len(clues) - 1 else '')
                 for index, (word, clue) in enumerate(clues.items()))
    lines.extend(['  },', '  "puzzles": {'])
    for index, (size, puzzles) in enumerate(output['puzzles'].items()):
        lines.append(f'    "{size}": [')
        lines.extend('      ' + json.dumps(grid, separators=(', ', ': ')) + (',' if i < len(puzzles) - 1 else '')
                     for i, grid in enumerate(puzzles))
        lines.append('    ]' + (',' if index < len(output['puzzles']) - 1 else ''))
    lines.extend(['  }', '}'])
    Path(path).write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('wordnet')
    parser.add_argument('wordlist')
    parser.add_argument('output')
    parser.add_argument('--size', type=int, choices=[5, 7, 11], action='append')
    parser.add_argument('--count', type=int, default=1000, help='Number of new puzzles per requested size. With --extend, this count is added to the existing library.')
    parser.add_argument('--extend', help='Existing generated crossword JSON. Its puzzle order and IDs are preserved.')
    args = parser.parse_args()
    lexicon = load_words(args.wordnet, args.wordlist)
    print(f'Eligible words: {len(lexicon)}', flush=True)
    dictionary = Dictionary(lexicon)
    output = json.loads(Path(args.extend).read_text(encoding='utf-8')) if args.extend else {'clues': {}, 'puzzles': {}}
    for size in args.size or [5, 7, 11]:
        previous = output['puzzles'].get(str(size), [])
        puzzles, clues = generate(size, args.count, dictionary, lexicon,
                                  random.Random(20261221 + size + len(previous)), previous, output['clues'])
        output['puzzles'][str(size)] = previous + order_puzzles(puzzles, previous[-1] if previous else None)
        output['clues'].update(clues)
        write_pool(output, args.output)


if __name__ == '__main__':
    main()
