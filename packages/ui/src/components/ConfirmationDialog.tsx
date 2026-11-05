import { PrimaryButton } from "./PrimaryButton";
import { SecondaryButton } from "./SecondaryButton";
import { Modal } from "./Modal";

type ConfirmationDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  closeLabel: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  closeLabel,
  onConfirm,
  onClose,
}: ConfirmationDialogProps) {
  return (
    <Modal open={open} title={title} closeLabel={closeLabel} onClose={onClose}>
      <p>{message}</p>
      <div className="vk-modal-actions">
        <SecondaryButton onClick={onClose}>{cancelLabel}</SecondaryButton>
        <PrimaryButton
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </PrimaryButton>
      </div>
    </Modal>
  );
}
