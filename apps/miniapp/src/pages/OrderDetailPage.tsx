import { CITIES, formatEuro, isCityId, type Locale } from "@vkidon/domain";
import { EmptyState, ErrorState, PriceDisplay, SecondaryButton, Skeleton, StatusBadge } from "@vkidon/ui";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { apiEnabled, fetchOrder, type RemoteOrder } from "../api";
import { usePreferences } from "../preferences";
import { useSession } from "../session";

const LOCALE_TAGS: Record<Locale, string> = { ru: "ru-RU", uk: "uk-UA", en: "en-GB", de: "de-DE" };

function tone(status: RemoteOrder["status"]): "neutral" | "success" | "warning" | "danger" {
  if (status === "COMPLETED") return "success";
  if (status === "CREATED") return "warning";
  if (status === "CANCELLED" || status === "EXPIRED" || status === "FAILED") return "danger";
  return "neutral";
}

export function OrderDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams();
  const number = params.number ?? "";
  const locale = usePreferences((state) => state.locale);
  const token = useSession();
  const remote = apiEnabled();
  const query = useQuery({
    queryKey: ["order", token, number],
    queryFn: () => fetchOrder(token ?? "", number),
    enabled: remote && Boolean(token) && number.length > 0,
  });
  const order = query.data;

  return (
    <>
      <SecondaryButton onClick={() => navigate("/orders")}>{t("orders.back")}</SecondaryButton>
      {!remote ? (
        <EmptyState title={t("orders.emptyTitle")} text={t("orders.emptyText")} />
      ) : !token ? (
        <EmptyState title={t("orders.needSessionTitle")} text={t("orders.needSessionText")} />
      ) : query.isLoading ? (
        <Skeleton height="160px" />
      ) : query.isError || !order ? (
        <ErrorState
          title={t("orders.loadErrorTitle")}
          text={t("orders.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <h1 className="vk-page-title">{order.number}</h1>
          <StatusBadge label={t(`orders.status.${order.status}`)} tone={tone(order.status)} />
          <p className="vk-muted">
            {isCityId(order.cityId) ? CITIES[order.cityId].name : order.cityId}
            {" · "}
            {new Intl.DateTimeFormat(LOCALE_TAGS[locale], { dateStyle: "medium", timeStyle: "short" }).format(
              new Date(order.createdAt),
            )}
          </p>
          <ul className="vk-check-list">
            {order.lines.map((line) => (
              <li key={line.variantId}>
                <span>
                  {line.name} × {line.qty}
                </span>
                <strong>{formatEuro(line.lineCents, locale)}</strong>
              </li>
            ))}
          </ul>
          <div className="vk-cart-total">
            <span>{t("orders.total")}</span>
            <PriceDisplay amount={formatEuro(order.totalCents, locale)} />
          </div>
          <p>{t("checkout.paymentMissing")}</p>
        </>
      )}
    </>
  );
}
