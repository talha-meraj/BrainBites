const WIDTH = 720;
const TILE = 100;
const GAP = 24;
const GRID_TOP = 91;

export default async function createHeatwordShareImage({ guesses, maxGuesses, won, timeSeconds, puzzleLabel, playerName, showLetters, theme }) {
    const canvas = document.createElement('canvas');
    const footerY = GRID_TOP + guesses.length * (TILE + GAP) + 14;
    canvas.width = WIDTH;
    canvas.height = footerY + 43;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create the result image.');

    const paper = theme.getPropertyValue('--paper').trim();
    const ink = theme.getPropertyValue('--ink').trim();
    const rule = theme.getPropertyValue('--line').trim();
    const brandFont = `700 23px ${theme.getPropertyValue('--font-brand').trim()}`;
    const tileFont = `${theme.getPropertyValue('--heatword-tile-weight').trim()} 48px ${theme.getPropertyValue('--mono').trim()}`;
    const colors = {
        exact: theme.getPropertyValue('--heat-exact').trim(),
        present: theme.getPropertyValue('--heat-present').trim(),
        hot: theme.getPropertyValue('--heat-near-one').trim(),
        warm: theme.getPropertyValue('--heat-near-five').trim(),
        cold: theme.getPropertyValue('--heat-far').trim()
    };

    const fonts = [document.fonts.load(brandFont, 'BrainBites')];
    if (showLetters) fonts.push(document.fonts.load(tileFont, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
    await Promise.allSettled(fonts);

    context.fillStyle = paper;
    context.fillRect(0, 0, WIDTH, canvas.height);
    context.strokeStyle = ink;
    context.lineWidth = 3;
    context.strokeRect(12, 12, WIDTH - 24, canvas.height - 24);

    context.textBaseline = 'middle';
    context.fillStyle = ink;
    context.font = brandFont;
    context.fillText('BrainBites', 40, 50);
    const brandEnd = 40 + context.measureText('BrainBites').width;
    context.font = '600 17px system-ui, sans-serif';
    context.textAlign = 'right';
    context.fillText(puzzleLabel, WIDTH - 40, 50, 175);
    const labelStart = WIDTH - 40 - Math.min(context.measureText(puzzleLabel).width, 175);
    const ruleStart = brandEnd + 22;
    const ruleEnd = labelStart - 22;

    if (showLetters) {
        const name = playerName || 'Guest';
        const halfNameWidth = Math.min(context.measureText(name).width, 190) / 2;
        context.textAlign = 'center';
        context.fillText(name, WIDTH / 2, 50, 190);
        context.fillStyle = rule;
        const rightRuleStart = WIDTH / 2 + halfNameWidth + 22;
        context.fillRect(ruleStart, 49, WIDTH / 2 - halfNameWidth - 22 - ruleStart, 2);
        context.fillRect(rightRuleStart, 49, ruleEnd - rightRuleStart, 2);
    } else {
        context.fillStyle = rule;
        context.fillRect(ruleStart, 49, ruleEnd - ruleStart, 2);
    }

    const gridLeft = (WIDTH - (5 * TILE + 4 * GAP)) / 2;
    context.textAlign = 'center';
    context.font = tileFont;
    context.lineWidth = 3;

    guesses.forEach(({ word, colors: rowColors }, row) => {
        rowColors.forEach((color, column) => {
            const x = gridLeft + column * (TILE + GAP);
            const y = GRID_TOP + row * (TILE + GAP);
            const split = color === 'present-hot' || color === 'present-warm';
            context.fillStyle = split ? colors[color.slice('present-'.length)] : colors[color] ?? paper;
            context.fillRect(x, y, TILE, TILE);
            if (split) {
                context.fillStyle = colors.present;
                context.beginPath();
                context.moveTo(x, y);
                context.lineTo(x + TILE, y);
                context.lineTo(x, y + TILE);
                context.closePath();
                context.fill();
            }
            context.strokeRect(x, y, TILE, TILE);

            if (showLetters && word?.[column]) {
                context.fillStyle = '#fff';
                context.fillText(word[column], x + TILE / 2, y + TILE / 2);
            }
        });
    });

    const seconds = Math.max(0, Math.floor(timeSeconds ?? 0));
    const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const timeLabel = `${won === false ? 'Time played' : 'Solve time'}  ${time}`;
    const guessLabel = `Guesses used  ${guesses.length}/${maxGuesses}`;
    context.font = '600 17px system-ui, sans-serif';
    context.fillStyle = ink;
    context.textAlign = 'left';
    context.fillText(timeLabel, 40, footerY);
    context.textAlign = 'right';
    context.fillText(guessLabel, WIDTH - 40, footerY);
    const dividerLeft = 54 + context.measureText(timeLabel).width;
    const dividerRight = WIDTH - 54 - context.measureText(guessLabel).width;
    context.fillStyle = rule;
    context.fillRect(dividerLeft, footerY - 1, dividerRight - dividerLeft, 2);

    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('Could not encode the result image.'));
        }, 'image/png');
    });
}
