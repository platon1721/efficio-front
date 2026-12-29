/** An amount as people write it: "2,5" and "2.5" are the same. Null if it isn't one, or isn't more than zero. */
export function parseAmount(text: string): number | null {
    const clean = text.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(clean)) return null;
    const value = Number(clean);
    return value > 0 ? value : null;
}

/** For reading: at most two decimals, so a third of a bottle is 0.33. */
export const roundAmount = (value: number) => String(Number(value.toFixed(2)));

/** Without needless zeros: 2 rather than 2.000000. */
export const formatAmount = (value: number) => String(Number(value.toFixed(6)));
