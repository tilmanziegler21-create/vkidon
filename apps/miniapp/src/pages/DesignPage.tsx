import {
  BottomSheet,
  CategoryChip,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  Modal,
  OrderCard,
  PrimaryButton,
  ProductCard,
  QuantitySelector,
  SearchField,
  SecondaryButton,
  Skeleton,
  StatusBadge,
  useToast,
} from "@vkidon/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function DesignPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState("catalog");
  const [qty, setQty] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [retried, setRetried] = useState(false);

  const chips = useMemo(
    () => [
      { id: "home", label: t("nav.home") },
      { id: "catalog", label: t("nav.catalog") },
      { id: "cart", label: t("nav.cart") },
    ],
    [t],
  );
  const samples = chips.map((item) => item.label);
  const visible = samples.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <h1 className="vk-page-title">{t("design.title")}</h1>
      <p className="vk-muted">{t("design.note")}</p>
      <div className="vk-stack">
        <PrimaryButton onClick={() => toast.push(t("design.toastText"))}>{t("design.primary")}</PrimaryButton>
        <SecondaryButton onClick={() => toast.push(t("design.toastText"))}>{t("design.secondary")}</SecondaryButton>
        <PrimaryButton onClick={() => setSheetOpen(true)}>{t("design.sheet")}</PrimaryButton>
        <SecondaryButton onClick={() => setModalOpen(true)}>{t("design.modal")}</SecondaryButton>
        <SecondaryButton onClick={() => setConfirmOpen(true)}>{t("design.confirm")}</SecondaryButton>
      </div>
      <div className="vk-chip-row">
        {chips.map((item) => (
          <CategoryChip
            key={item.id}
            label={item.label}
            selected={chip === item.id}
            onClick={() => setChip(item.id)}
          />
        ))}
      </div>
      <SearchField
        value={query}
        onChange={setQuery}
        label={t("design.search")}
        placeholder={t("design.search")}
        clearLabel={t("common.close")}
      />
      {visible.length === 0 ? <p className="vk-muted">{t("design.noResults")}</p> : null}
      <ul className="vk-product-specs">
        {visible.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <QuantitySelector
        value={qty}
        onChange={setQty}
        label={t("design.quantity")}
        decreaseLabel={t("design.decrease")}
        increaseLabel={t("design.increase")}
      />
      <div className="vk-grid-2">
        <ProductCard
          brand={t("design.specimenBrand")}
          line={t("design.specimenLine")}
          variant={t("design.specimenVariant")}
          imageAlt=""
          emptyImageLabel={t("common.notSpecified")}
          specs={["10 mg/pouch", t("common.notSpecified")]}
          price="8,90 €"
          availability={t("design.inStock")}
          available
          onOpen={() => toast.push(t("design.toastText"))}
        />
        <ProductCard
          brand={t("design.specimenBrand")}
          line={t("design.specimenLine")}
          variant={t("design.specimenVariant")}
          imageAlt=""
          emptyImageLabel={t("common.notSpecified")}
          specs={["20"]}
          price="8,90 €"
          availability={t("design.outOfStock")}
          available={false}
          onOpen={() => toast.push(t("design.toastText"))}
        />
      </div>
      <OrderCard
        number="#1001"
        statusLabel="CREATED"
        tone="warning"
        summary={t("design.orderSummary")}
        total="8,90 €"
        datetime="12:30"
        onOpen={() => toast.push(t("design.toastText"))}
      />
      <div className="vk-stack">
        <StatusBadge label="CREATED" />
        <StatusBadge label="READY" tone="success" />
        <StatusBadge label="CANCELLED" tone="danger" />
      </div>
      <EmptyState title={t("design.emptyTitle")} text={t("design.emptyText")} />
      <ErrorState
        title={t("design.errorTitle")}
        text={retried ? t("design.toastText") : t("design.errorText")}
        retryLabel={t("design.retry")}
        onRetry={() => setRetried(true)}
      />
      <div className="vk-stack">
        <Skeleton height="18px" />
        <Skeleton height="120px" radius="18px" />
      </div>
      <BottomSheet
        open={sheetOpen}
        title={t("design.sheet")}
        closeLabel={t("common.close")}
        onClose={() => setSheetOpen(false)}
      >
        <p>{t("design.sheetText")}</p>
      </BottomSheet>
      <Modal
        open={modalOpen}
        title={t("design.modal")}
        closeLabel={t("common.close")}
        onClose={() => setModalOpen(false)}
      >
        <p>{t("design.modalText")}</p>
      </Modal>
      <ConfirmationDialog
        open={confirmOpen}
        title={t("design.confirmTitle")}
        message={t("design.confirmText")}
        confirmLabel={t("common.confirm")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        onConfirm={() => toast.push(t("design.toastText"))}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
