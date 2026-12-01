import { quoteOffers, type CartQuoteRow, type CityOffer } from "@vkidon/domain";
import type { CartLine } from "@vkidon/contracts";
import { isTinId, tinLineCents } from "./tins";

export function quoteTinOffers(
  items: readonly CityOffer[],
  lines: readonly CartLine[],
): { rows: CartQuoteRow[]; totalCents: number } {
  const quote = quoteOffers(items, lines);
  const rows = quote.rows.map((row) => {
    if (!row.purchasable || !isTinId(row.variantId)) return row;
    const lineCents = tinLineCents(row.qty);
    return {
      ...row,
      unitCents: Math.round(lineCents / row.qty),
      lineCents,
    };
  });
  return {
    rows,
    totalCents: rows.reduce((sum, row) => sum + (row.lineCents ?? 0), 0),
  };
}
