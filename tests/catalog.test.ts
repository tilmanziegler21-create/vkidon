import { describe, expect, it } from "vitest";
import { addLine, emptyCarts } from "../packages/domain/src/index";
import {
  cityOffer,
  cityOffers,
  filterCityOffers,
  quoteCart,
  roomToAdd,
} from "../packages/domain/src/catalog";

const openFilters = {
  query: "",
  category: null,
  brand: null,
  format: null,
  nicotineMgPerPouch: null,
  pouchesPerCan: null,
  inStockOnly: false,
};

describe("preview catalog", () => {
  it("keeps each city offer separate and hides inactive items", () => {
    const muc = cityOffers("muc").map((item) => item.variant.id);
    const fra = cityOffers("fra").map((item) => item.variant.id);
    expect(muc).toEqual(["sample-mint", "sample-berry", "garant-extreme"]);
    expect(fra).toEqual(["sample-berry", "sample-citrus", "garant-extreme"]);
    expect(cityOffer("muc", "garant-extreme")?.offer.priceCents).toBeNull();
    expect(cityOffer("muc", "garant-extreme")?.offer.available).toBeNull();
    expect(muc).not.toContain("sample-hidden");
    expect(cityOffer("fra", "sample-mint")).toBeNull();
  });

  it("does not copy mg per pouch into mg per gram", () => {
    const berry = cityOffer("ham", "sample-berry");
    expect(berry?.variant.nicotineMgPerPouch).toBe(8);
    expect(berry?.variant.nicotineMgPerG).toBeNull();
  });

  it("filters by search, stock, strength and format", () => {
    expect(filterCityOffers("muc", { ...openFilters, query: "sample-mint" }).map((item) => item.variant.id)).toEqual([
      "sample-mint",
    ]);
    expect(filterCityOffers("muc", { ...openFilters, query: "berry" }).map((item) => item.variant.id)).toEqual([
      "sample-berry",
    ]);
    expect(filterCityOffers("muc", { ...openFilters, inStockOnly: true }).map((item) => item.variant.id)).toEqual([
      "sample-mint",
    ]);
    expect(
      filterCityOffers("ham", { ...openFilters, nicotineMgPerPouch: 8 }).map((item) => item.variant.id),
    ).toEqual(["sample-berry"]);
    expect(filterCityOffers("muc", { ...openFilters, format: "slim" }).map((item) => item.variant.id)).toEqual([
      "sample-mint",
    ]);
  });

  it("quotes only the current city and skips stock that cannot be bought", () => {
    const carts = addLine(addLine(emptyCarts(), "muc", "sample-mint", 2), "fra", "sample-citrus", 1);
    const muc = quoteCart("muc", carts.muc);
    expect(muc.totalCents).toBe(1780);
    expect(quoteCart("fra", carts.fra).totalCents).toBe(1200);
    const berry = addLine(emptyCarts(), "muc", "sample-berry", 1);
    expect(quoteCart("muc", berry.muc).rows[0]?.purchasable).toBe(false);
    expect(quoteCart("muc", berry.muc).totalCents).toBe(0);
  });

  it("limits how many units can be added", () => {
    const lines = addLine(emptyCarts(), "ham", "sample-mint", 2).ham;
    expect(roomToAdd("ham", lines, "sample-mint")).toBe(0);
    expect(roomToAdd("ham", [], "sample-mint")).toBe(2);
    expect(roomToAdd("fra", [], "sample-mint")).toBe(0);
  });
});
