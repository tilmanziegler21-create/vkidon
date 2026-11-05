import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useOverlayHistory } from "../useOverlayHistory";
import { IconButton } from "./IconButton";

type BottomSheetProps = {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export function BottomSheet({ open, title, closeLabel, onClose, children }: BottomSheetProps) {
  const titleId = useId();
  const reduced = useReducedMotion();
  const controls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlayHistory(open, onClose);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            className="vk-backdrop"
            aria-label={closeLabel}
            onClick={onClose}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
          />
          <motion.div
            ref={panelRef}
            className="vk-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 700) onClose();
            }}
            initial={reduced ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduced ? undefined : { y: "100%" }}
            transition={{ duration: reduced ? 0 : 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div
              className="vk-sheet-handle"
              onPointerDown={(event) => controls.start(event)}
            />
            <div className="vk-sheet-head">
              <h2 id={titleId}>{title}</h2>
              <IconButton label={closeLabel} onClick={onClose}>
                ×
              </IconButton>
            </div>
            <div className="vk-sheet-body">{children}</div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
