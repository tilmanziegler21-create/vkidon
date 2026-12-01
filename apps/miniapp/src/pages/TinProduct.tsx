import { formatEuro } from "@vkidon/domain";
import { PrimaryButton, useToast } from "@vkidon/ui";
import { ChevronLeft, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { TIN_PACKS, TIN_STOCK, TINS, tinLineCents, type Tin } from "../storefront/tins";
import { usePreferences } from "../preferences";

export function TinProduct({ tin }: { tin: Tin }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const locale = usePreferences((state) => state.locale);
  const cityId = usePreferences((state) => state.cityId);
  const inCart = usePreferences((state) => state.carts[cityId].find((line) => line.variantId === tin.id)?.qty ?? 0);
  const addToCart = usePreferences((state) => state.addToCart);
  const setQty = usePreferences((state) => state.setQty);
  const requested = Number(params.get("pack"));
  const [qty, setLocalQty] = useState(TIN_PACKS.some((pack) => pack.qty === requested) ? requested : 1);
  const total = tinLineCents(qty);

  return (
    <div className="vk-shop vk-tin-page">
      <button type="button" className="vk-back" onClick={() => navigate(-1)}>
        <ChevronLeft size={18} strokeWidth={1.75} />
        {t("shop.back")}
      </button>
      <div className="vk-tin-hero">
        <img src={tin.image} alt={`${tin.brand} ${tin.name}`} />
      </div>
      <div className="vk-tin-title">
        <div>
          <h1>
            {tin.brand} {tin.name}
          </h1>
          <p>{t("shop.snus", { brand: tin.brand })}</p>
        </div>
        <span className="vk-stock-pill">{t("catalog.inStockLabel")}</span>
      </div>
      <div className="vk-tin-specs">
        {tin.strengthMg !== null ? (
          <Spec label={t("shop.strength")} value={t("shop.mg", { value: tin.strengthMg })} />
        ) : tin.strengthLabel ? (
          <Spec label={t("shop.strength")} value={tin.strengthLabel} />
        ) : null}
        <Spec label={t("shop.format")} value={t("shop.pouches")} />
        <Spec label={t("shop.flavor")} value={tin.flavor} />
      </div>
      <div className="vk-flavor-head">
        <h2>{t("shop.flavor")}</h2>
      </div>
      <div className="vk-flavor-row">
        {TINS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === tin.id ? "is-on" : ""}
            aria-pressed={item.id === tin.id}
            onClick={() => navigate(`/product/${item.id}?pack=${qty}`)}
          >
            <img src={item.image} alt="" />
            <span>{item.flavor}</span>
          </button>
        ))}
      </div>
      <h2 className="vk-pack-title">{t("shop.betterWithQty")}</h2>
      <div className="vk-qty-packs">
        {TIN_PACKS.map((pack) => {
          const disabled = pack.qty > TIN_STOCK;
          return (
            <button
              key={pack.qty}
              type="button"
              className={[
                "vk-qty-pack",
                pack.qty === qty ? "is-on" : "",
                pack.promo ? "is-promo" : "",
                pack.qty === 5 ? "is-better" : "",
                pack.qty === 10 ? "is-wide" : "",
              ].join(" ")}
              aria-pressed={pack.qty === qty}
              disabled={disabled}
              onClick={() => setLocalQty(pack.qty)}
            >
              <span className="vk-qty-pack-top">
                <strong>{t("shop.piece", { count: pack.qty })}</strong>
                {pack.promo ? <em>{t("shop.promo")}</em> : null}
                {pack.qty === 5 ? <em>{t("shop.better")}</em> : null}
              </span>
              <b>{formatEuro(pack.cents, locale)}</b>
              <small>{t("shop.perPiece", { amount: formatEuro(pack.perCents, locale) })}</small>
              {pack.saveCents > 0 ? <em className="vk-save">{t("shop.save", { amount: formatEuro(pack.saveCents, locale) })}</em> : null}
            </button>
          );
        })}
      </div>
      <div className="vk-buy-bar vk-tin-buy">
        <div className="vk-tin-stepper">
          <button type="button" aria-label={t("product.decrease")} disabled={qty <= 1} onClick={() => setLocalQty((value) => Math.max(1, value - 1))}>
            −
          </button>
          <span>{t("shop.piece", { count: qty })}</span>
          <button
            type="button"
            aria-label={t("product.increase")}
            disabled={qty >= TIN_STOCK}
            onClick={() => setLocalQty((value) => Math.min(TIN_STOCK, value + 1))}
          >
            +
          </button>
        </div>
        <p className="vk-tin-total">
          {t("shop.total")} <strong>{formatEuro(total, locale)}</strong>
        </p>
        <PrimaryButton
          block
          disabled={qty > TIN_STOCK}
          onClick={() => {
            if (inCart === 0) addToCart(tin.id, qty, TIN_STOCK);
            else setQty(tin.id, qty, TIN_STOCK);
            toast.push(t("product.added"));
          }}
        >
          <ShoppingCart size={16} strokeWidth={2} aria-hidden="true" />
          {t("product.add")}
        </PrimaryButton>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <span className="vk-tin-spec">
      <strong>{value}</strong>
      <small>{label}</small>
    </span>
  );
}
