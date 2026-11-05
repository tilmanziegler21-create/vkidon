import { EMPTY_FILTERS, type CatalogFilters, type ProductCategory } from "@vkidon/domain";

const KEY = "vkidon.catalog.view";

export type CatalogViewState = CatalogFilters & {
  scrollTop: number;
};

function emptyView(): CatalogViewState {
  return { ...EMPTY_FILTERS, scrollTop: 0 };
}

export function readCatalogView(): CatalogViewState {
  const fallback = emptyView();
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CatalogViewState>;
    return {
      query: typeof parsed.query === "string" ? parsed.query : "",
      category: parsed.category === "pouch" ? parsed.category : null,
      brand: typeof parsed.brand === "string" ? parsed.brand : null,
      format: typeof parsed.format === "string" ? parsed.format : null,
      nicotineMgPerPouch: typeof parsed.nicotineMgPerPouch === "number" ? parsed.nicotineMgPerPouch : null,
      pouchesPerCan: typeof parsed.pouchesPerCan === "number" ? parsed.pouchesPerCan : null,
      inStockOnly: parsed.inStockOnly === true,
      scrollTop: typeof parsed.scrollTop === "number" && parsed.scrollTop >= 0 ? parsed.scrollTop : 0,
    };
  } catch {
    return fallback;
  }
}

export function writeCatalogView(state: CatalogViewState): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* session storage can be blocked */
  }
}

export function shellMain(): HTMLElement | null {
  const node = document.querySelector(".vk-shell-main");
  return node instanceof HTMLElement ? node : null;
}

export function openCategory(category: ProductCategory | null): void {
  writeCatalogView({ ...EMPTY_FILTERS, category, scrollTop: 0 });
}
