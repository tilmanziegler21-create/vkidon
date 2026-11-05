import { CITY_IDS, formatEuro, isCityId, isLocale, type CityId } from "@vkidon/domain";
import { PrimaryButton, SecondaryButton } from "@vkidon/ui";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiClientError, apiEnabled, request } from "./api";

const SESSION_KEY = "vkidon.admin.session";
const PREFS_KEY = "vkidon-admin-preferences";

type Role = "customer" | "courier" | "city_manager" | "admin" | "superadmin";
type Panel = "orders" | "stock" | "staff" | "audit";
type Order = {
  number: string;
  status: string;
  cityId: string;
  totalCents: number;
  customerName: string | null;
  lines: Array<{ name: string; qty: number }>;
};
type StockItem = { variantId: string; name: string; onHand: number; reserved: number; available: number; priceCents: number };
type StaffMember = { telegramId: string; role: string; firstName: string | null; cityIds: string[] };
type AuditEntry = { action: string; cityId: string | null; entity: string; entityId: string; detail: string | null; createdAt: string; actorTelegramId: string | null };
type City = { id: string; name: string; place: string | null; hours: string | null };

const NEXT: Record<string, string[]> = {
  CREATED: ["CONFIRMED", "CANCELLED", "FAILED"],
  CONFIRMED: ["READY", "CANCELLED", "FAILED"],
  READY: ["COMPLETED", "CANCELLED", "FAILED"],
};

export function App() {
  const { t, i18n } = useTranslation();
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(SESSION_KEY));
  const [role, setRole] = useState<Role | null>(null);
  const [panel, setPanel] = useState<Panel>("orders");
  const [cityId, setCityId] = useState<CityId>("muc");
  const [cities, setCities] = useState<City[]>([]);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [stock, setStock] = useState<StockItem[] | null>(null);
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === "light" ? "light" : "dark");

  useEffect(() => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!apiEnabled() || token || !initData) return;
    void request<{ token: string }>("/v1/auth/telegram", null, {
      method: "POST",
      body: JSON.stringify({ initData }),
    })
      .then((body) => {
        sessionStorage.setItem(SESSION_KEY, body.token);
        setToken(body.token);
      })
      .catch(() => setNotice(t("admin.needSessionText")));
  }, [t, token]);

  useEffect(() => {
    if (!token) return;
    let gone = false;
    void request<{ role: Role }>("/v1/me", token)
      .then((body) => {
        if (!gone) setRole(body.role);
      })
      .catch((error: unknown) => {
        if (gone) return;
        if (error instanceof ApiClientError && error.status === 401) {
          sessionStorage.removeItem(SESSION_KEY);
          setToken(null);
        }
      });
    void request<{ cities: City[] }>("/v1/cities", token)
      .then((body) => {
        if (!gone) setCities(body.cities);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [token]);

  const allowed = role === "admin" || role === "superadmin";

  const load = () => {
    if (!token || !allowed) return;
    setNotice(null);
    const fail = () => setNotice(t("admin.rejected"));
    if (panel === "orders") {
      void request<{ orders: Order[] }>(`/v1/admin/orders?city=${cityId}`, token)
        .then((body) => setOrders(body.orders))
        .catch(fail);
    }
    if (panel === "stock") {
      void request<{ items: StockItem[] }>(`/v1/admin/stock?city=${cityId}`, token)
        .then((body) => setStock(body.items))
        .catch(fail);
    }
    if (panel === "staff" && role === "superadmin") {
      void request<{ staff: StaffMember[] }>("/v1/admin/staff", token)
        .then((body) => setStaff(body.staff))
        .catch(fail);
    }
    if (panel === "audit") {
      void request<{ entries: AuditEntry[] }>(`/v1/admin/audit?city=${cityId}`, token)
        .then((body) => setAudit(body.entries))
        .catch(fail);
    }
  };

  useEffect(() => {
    load();
    // Reload when the operator changes city or panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, role, panel, cityId]);

  const savePrefs = (next: { theme?: string; locale?: string }) => {
    const current = readPrefs();
    const value = { ...current, ...next };
    localStorage.setItem(PREFS_KEY, JSON.stringify(value));
    if (value.theme === "light" || value.theme === "dark") {
      document.documentElement.dataset.theme = value.theme;
      setTheme(value.theme);
    }
    if (value.locale) {
      document.documentElement.lang = value.locale;
      void i18n.changeLanguage(value.locale);
    }
  };

  return (
    <main className="vk-admin">
      <h1 className="vk-page-title">{t("admin.title")}</h1>
      <p>{t("admin.preview")}</p>
      <div className="vk-admin-tabs">
        {(["ru", "uk", "en", "de"] as const).map((locale) => (
          <SecondaryButton key={locale} onClick={() => savePrefs({ locale })}>
            {t(`language.${locale}`)}
          </SecondaryButton>
        ))}
        <SecondaryButton onClick={() => savePrefs({ theme: theme === "dark" ? "light" : "dark" })}>
          {theme === "dark" ? t("profile.themeLight") : t("profile.themeDark")}
        </SecondaryButton>
      </div>
      {!apiEnabled() ? (
        <section className="vk-static">
          <h2>{t("admin.noApiTitle")}</h2>
          <p>{t("admin.noApiText")}</p>
        </section>
      ) : null}
      {apiEnabled() && !token ? (
        <section className="vk-static">
          <h2>{t("admin.needSessionTitle")}</h2>
          <p>{t("admin.needSessionText")}</p>
        </section>
      ) : null}
      {token && role && !allowed ? (
        <section className="vk-static">
          <h2>{t("admin.forbiddenTitle")}</h2>
          <p>{t("admin.forbiddenText")}</p>
        </section>
      ) : null}
      {allowed ? (
        <>
          <label className="vk-stack">
            <span>{t("profile.city")}</span>
            <select value={cityId} onChange={(event) => isCityId(event.target.value) && setCityId(event.target.value)}>
              {(cities.length > 0 ? cities : CITY_IDS.map((id) => ({ id, name: id }))).map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
          <div className="vk-admin-tabs">
            <SecondaryButton onClick={() => setPanel("orders")}>{t("admin.orders")}</SecondaryButton>
            <SecondaryButton onClick={() => setPanel("stock")}>{t("admin.stock")}</SecondaryButton>
            {role === "superadmin" ? (
              <SecondaryButton onClick={() => setPanel("staff")}>{t("admin.staff")}</SecondaryButton>
            ) : null}
            <SecondaryButton onClick={() => setPanel("audit")}>{t("admin.audit")}</SecondaryButton>
          </div>
          {notice ? <p>{notice}</p> : null}
          {panel === "orders" ? (
            <OrderList
              orders={orders}
              onMove={(number, status) => {
                if (!token) return;
                void request(`/v1/orders/${number.slice(1)}/transition`, token, {
                  method: "POST",
                  body: JSON.stringify({ status }),
                })
                  .then(() => load())
                  .catch(() => setNotice(t("admin.rejected")));
              }}
            />
          ) : null}
          {panel === "stock" ? <StockList items={stock} token={token} cityId={cityId} onDone={load} onReject={() => setNotice(t("admin.rejected"))} /> : null}
          {panel === "staff" && role === "superadmin" ? (
            <StaffList members={staff} token={token} onDone={load} onReject={() => setNotice(t("admin.rejected"))} />
          ) : null}
          {panel === "audit" ? <AuditList entries={audit} /> : null}
        </>
      ) : null}
    </main>
  );
}

function readPrefs(): { theme?: string; locale?: string } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as { theme?: string; locale?: string }) : {};
  } catch {
    return {};
  }
}

function OrderList({ orders, onMove }: { orders: Order[] | null; onMove: (number: string, status: string) => void }) {
  const { t, i18n } = useTranslation();
  if (!orders) return null;
  if (orders.length === 0) return <p>{t("admin.empty")}</p>;
  return (
    <div className="vk-stack">
      {orders.map((order) => (
        <section key={order.number} className="vk-static">
          <h2>
            {order.number} · {t(`orders.status.${order.status}`, { defaultValue: order.status })}
          </h2>
          <p>
            {order.customerName ?? t("common.notSpecified")} · {formatEuro(order.totalCents, isLocale(i18n.language) ? i18n.language : "en")}
          </p>
          <p>{order.lines.map((line) => `${line.name} × ${line.qty}`).join(", ")}</p>
          <div className="vk-admin-tabs">
            {(NEXT[order.status] ?? []).map((status) => (
              <SecondaryButton key={status} onClick={() => onMove(order.number, status)}>
                {t(`orders.status.${status}`, { defaultValue: status })}
              </SecondaryButton>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function StockList({
  items,
  token,
  cityId,
  onDone,
  onReject,
}: {
  items: StockItem[] | null;
  token: string | null;
  cityId: string;
  onDone: () => void;
  onReject: () => void;
}) {
  const { t } = useTranslation();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  if (!items) return null;
  if (items.length === 0) return <p>{t("admin.empty")}</p>;
  return (
    <div className="vk-stack">
      {items.map((item) => (
        <section key={item.variantId} className="vk-static">
          <h2>{item.name}</h2>
          <p>
            {t("admin.onHand")} {item.onHand} · {t("admin.reserved")} {item.reserved} · {t("admin.available")} {item.available}
          </p>
          <input
            inputMode="numeric"
            aria-label={t("admin.onHand")}
            value={drafts[item.variantId] ?? String(item.onHand)}
            onChange={(event) => setDrafts((current) => ({ ...current, [item.variantId]: event.target.value }))}
          />
          <PrimaryButton
            onClick={() => {
              const onHand = Number(drafts[item.variantId] ?? item.onHand);
              if (!token || !Number.isInteger(onHand)) return;
              void request("/v1/admin/stock", token, {
                method: "POST",
                body: JSON.stringify({ cityId, variantId: item.variantId, onHand }),
              })
                .then(() => onDone())
                .catch(onReject);
            }}
          >
            {t("admin.save")}
          </PrimaryButton>
        </section>
      ))}
    </div>
  );
}

function StaffList({
  members,
  token,
  onDone,
  onReject,
}: {
  members: StaffMember[] | null;
  token: string | null;
  onDone: () => void;
  onReject: () => void;
}) {
  const { t } = useTranslation();
  const [telegramId, setTelegramId] = useState("");
  const [role, setRole] = useState("courier");
  const [cityIds, setCityIds] = useState<string[]>(["muc"]);
  if (!members) return null;
  return (
    <div className="vk-stack">
      {members.length === 0 ? <p>{t("admin.empty")}</p> : null}
      {members.map((member) => (
        <section key={member.telegramId} className="vk-static">
          <h2>{member.firstName ?? member.telegramId}</h2>
          <p>
            {member.role} · {member.telegramId} · {member.cityIds.join(", ") || t("common.notSpecified")}
          </p>
        </section>
      ))}
      <section className="vk-static">
        <h2>{t("admin.assign")}</h2>
        <input aria-label={t("admin.telegramId")} value={telegramId} onChange={(event) => setTelegramId(event.target.value)} />
        <select aria-label={t("admin.role")} value={role} onChange={(event) => setRole(event.target.value)}>
          {(["courier", "city_manager", "admin", "superadmin", "customer"] as const).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <div className="vk-admin-tabs">
          {CITY_IDS.map((id) => (
            <SecondaryButton
              key={id}
              onClick={() =>
                setCityIds((current) => (current.includes(id) ? current.filter((city) => city !== id) : [...current, id]))
              }
            >
              {cityIds.includes(id) ? `${id} · ${t("common.selected")}` : id}
            </SecondaryButton>
          ))}
        </div>
        <PrimaryButton
          onClick={() => {
            if (!token || !/^[0-9]+$/.test(telegramId)) return;
            void request("/v1/admin/staff", token, {
              method: "POST",
              body: JSON.stringify({ telegramId, role, cityIds }),
            })
              .then(() => onDone())
              .catch(onReject);
          }}
        >
          {t("admin.assign")}
        </PrimaryButton>
      </section>
    </div>
  );
}

function AuditList({ entries }: { entries: AuditEntry[] | null }) {
  const { t } = useTranslation();
  if (!entries) return null;
  if (entries.length === 0) return <p>{t("admin.empty")}</p>;
  return (
    <div className="vk-stack">
      {entries.map((entry) => (
        <section key={`${entry.createdAt}-${entry.entity}-${entry.entityId}-${entry.action}`} className="vk-static">
          <h2>{entry.action}</h2>
          <p>
            {entry.entity} {entry.entityId} · {entry.cityId ?? t("common.notSpecified")} · {entry.actorTelegramId ?? t("common.notSpecified")}
          </p>
          {entry.detail ? <p>{entry.detail}</p> : null}
        </section>
      ))}
    </div>
  );
}
