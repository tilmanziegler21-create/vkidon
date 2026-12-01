import { CITIES, PREVIEW_PAYMENT_METHODS, formatEuro, fulfillmentForCity } from "@vkidon/domain";
import { EmptyState, ErrorState, PriceDisplay, PrimaryButton, SecondaryButton } from "@vkidon/ui";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ApiClientError, apiEnabled, createOrder, fetchCities } from "../api";
import { useCityCatalog } from "../catalog/use-offers";
import { usePreferences } from "../preferences";
import { useSession } from "../session";
import { quoteTinOffers } from "../storefront/quote";

export function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const lines = usePreferences((state) => state.carts[cityId]);
  const clearCity = usePreferences((state) => state.clearCity);
  const catalog = useCityCatalog(cityId);
  const token = useSession();
  const quote = quoteTinOffers(catalog.items, lines);
  const methods = fulfillmentForCity(cityId);
  const [method, setMethod] = useState(methods[0] ?? "pickup");
  const [notice, setNotice] = useState<"offline" | "session" | "stock" | "failed" | null>(null);
  const [savedNumber, setSavedNumber] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());
  const payable = quote.rows.filter((row) => row.purchasable);
  const remote = apiEnabled();
  const [place, setPlace] = useState<string | null>(null);
  const [hours, setHours] = useState<string | null>(null);
  const configured = Boolean(place && hours) && PREVIEW_PAYMENT_METHODS.length > 0;

  useEffect(() => {
    if (!remote) return;
    let gone = false;
    void fetchCities()
      .then((cities) => {
        if (gone) return;
        const city = cities.find((item) => item.id === cityId);
        setPlace(city?.place ?? null);
        setHours(city?.hours ?? null);
      })
      .catch(() => {
        if (gone) return;
        setPlace(null);
        setHours(null);
      });
    return () => {
      gone = true;
    };
  }, [remote, cityId]);

  if (savedNumber) {
    return (
      <>
        <h1 className="vk-page-title">{t("checkout.title")}</h1>
        <section className="vk-static">
          <h2>{t("checkout.savedTitle", { number: savedNumber })}</h2>
          <p>{t("checkout.savedText")}</p>
        </section>
        <PrimaryButton block onClick={() => navigate("/orders")}>
          {t("checkout.toOrders")}
        </PrimaryButton>
      </>
    );
  }

  if (lines.length === 0) {
    return (
      <>
        <h1 className="vk-page-title">{t("checkout.title")}</h1>
        <EmptyState title={t("cart.emptyTitle")} text={t("checkout.empty")} />
      </>
    );
  }

  const submit = () => {
    if (!configured) return;
    if (!remote) {
      setNotice("offline");
      return;
    }
    if (!token) {
      setNotice("session");
      return;
    }
    setPending(true);
    setNotice(null);
    void createOrder(token, idempotencyKey.current, {
      cityId,
      lines: payable.map((row) => ({ variantId: row.variantId, qty: row.qty })),
    })
      .then((order) => {
        clearCity();
        setSavedNumber(order.number);
      })
      .catch((error: unknown) => {
        setNotice(error instanceof ApiClientError && error.code === "insufficient_stock" ? "stock" : "failed");
      })
      .finally(() => setPending(false));
  };

  return (
    <>
      <h1 className="vk-page-title">{t("checkout.title")}</h1>
      {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
      {catalog.error ? (
        <ErrorState
          title={t("catalog.loadErrorTitle")}
          text={t("catalog.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={catalog.reload}
        />
      ) : null}
      <section className="vk-static">
        <h2>{t("checkout.items")}</h2>
        <ul className="vk-check-list">
          {payable.map((row) => {
            const item = catalog.items.find((entry) => entry.variant.id === row.variantId);
            return (
              <li key={row.variantId}>
                <span>
                  {item?.variant.line ?? row.variantId} × {row.qty}
                </span>
                <strong>{row.lineCents !== null ? formatEuro(row.lineCents, locale) : "—"}</strong>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="vk-static">
        <h2>{t("checkout.city")}</h2>
        <p>{CITIES[cityId].name}</p>
      </section>
      <section className="vk-static">
        <h2>{t("checkout.fulfillment")}</h2>
        <div className="vk-stack">
          {methods.map((item) => (
            <button
              key={item}
              type="button"
              className="vk-row"
              aria-pressed={method === item}
              onClick={() => setMethod(item)}
            >
              <span>{t(`checkout.${item}`)}</span>
              <strong>{method === item ? t("common.selected") : ""}</strong>
            </button>
          ))}
        </div>
        <p>{place ? place : t("checkout.placeMissing")}</p>
        <p>{hours ? hours : t("checkout.timeMissing")}</p>
      </section>
      <section className="vk-static">
        <h2>{t("checkout.payment")}</h2>
        {PREVIEW_PAYMENT_METHODS.length === 0 ? <p>{t("checkout.paymentMissing")}</p> : null}
      </section>
      <div className="vk-cart-bar">
        <div className="vk-cart-total">
          <span>{t("checkout.total")}</span>
          <PriceDisplay amount={formatEuro(quote.totalCents, locale)} />
        </div>
        {notice === "offline" ? (
          <div className="vk-static">
            <h2>{t("checkout.notSavedTitle")}</h2>
            <p>{t("checkout.notSavedText")}</p>
          </div>
        ) : null}
        {notice === "session" ? (
          <div className="vk-static">
            <h2>{t("checkout.needSessionTitle")}</h2>
            <p>{t("checkout.needSessionText")}</p>
          </div>
        ) : null}
        {notice === "stock" ? (
          <div className="vk-static">
            <h2>{t("checkout.stockTitle")}</h2>
            <p>{t("checkout.stockText")}</p>
          </div>
        ) : null}
        {notice === "failed" ? (
          <div className="vk-static">
            <h2>{t("checkout.failedTitle")}</h2>
            <p>{t("checkout.failedText")}</p>
          </div>
        ) : null}
        {configured ? null : <p className="vk-banner">{t("checkout.notReady")}</p>}
        <PrimaryButton
          block
          disabled={!configured || payable.length === 0 || pending || notice === "offline" || catalog.loading || catalog.error}
          onClick={submit}
        >
          {t("checkout.submit")}
        </PrimaryButton>
        <SecondaryButton block onClick={() => navigate("/cart")}>
          {t("checkout.backToCart")}
        </SecondaryButton>
      </div>
    </>
  );
}
