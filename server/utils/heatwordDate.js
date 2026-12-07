export default function heatwordDate(timeZone = 'UTC', now = new Date()) {
    if (typeof timeZone !== 'string' || !/^[a-z][a-z0-9_+/-]{0,99}$/i.test(timeZone)) return null;

    try {
        const parts = new Intl.DateTimeFormat('en', {
            timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(now);
        const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
        return `${fields.year}-${fields.month}-${fields.day}`;
    } catch (error) {
        if (error instanceof RangeError) return null;
        throw error;
    }
}
