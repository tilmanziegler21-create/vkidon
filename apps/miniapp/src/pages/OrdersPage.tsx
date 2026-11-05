import { formatEuro, type Locale } from "@vkidon/domain";
import { EmptyState, ErrorState, OrderCard, Skeleton } from "@vkidon/ui";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { apiEnabled, fetchOrders, type RemoteOrder } from "../api";
import { usePreferences } from "../preferences";
import { useSession } from "../session";

const LOCALE_TAGS: Record<Locale, string> = { ru: "ru-RU", uk: "uk-UA", en: "en-GB", de: "de-DE" };

function tone(status: RemoteOrder["status"]): "neutral" | "success" | "warning" | "danger" {
  if (status === "COMPLETED") return "success";
  if (status === "CREATED") return "warning";
  if (status === "CANCELLED" || status === "EXPIRED" || status === "FAILED") return "danger";
  return "neutral";
}

export function OrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const locale = usePreferences((state) => state.locale);
  const token = useSession();
  const remote = apiEnabled();
  const query = useQuery({
    queryKey: ["orders", token],
    queryFn: () => fetchOrders(token ?? ""),
    enabled: remote && Boolean(token),
  });

  return (
    <>
      <h1 className="vk-page-title">{t("orders.title")}</h1>
      {!remote ? (
        <EmptyState title={t("orders.emptyTitle")} text={t("orders.emptyText")} />
      ) : !token ? (
        <EmptyState title={t("orders.needSessionTitle")} text={t("orders.needSessionText")} />
      ) : query.isLoading ? (
        <Skeleton height="120px" />
      ) : query.isError ? (
        <ErrorState
          title={t("orders.loadErrorTitle")}
          text={t("orders.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={() => void query.refetch()}
        />
      ) : query.data && query.data.length > 0 ? (
        <div className="vk-stack">
          {query.data.map((order) => (
            <OrderCard
              key={order.number}
              number={order.number}
              statusLabel={t(`orders.status.${order.status}`)}
              tone={tone(order.status)}
              summary={order.lines.map((line) => `${line.name} × ${line.qty}`).join(", ")}
              total={formatEuro(order.totalCents, locale)}
              datetime={new Intl.DateTimeFormat(LOCALE_TAGS[locale], { dateStyle: "medium", timeStyle: "short" }).format(
                new Date(order.createdAt),
              )}
              onOpen={() => navigate(`/orders/${order.number.slice(1)}`)}
            />
          ))}
        </div>
      ) : (
        <EmptyState title={t("orders.emptySavedTitle")} text={t("orders.emptySavedText")} />
      )}
    </>
  );
}
