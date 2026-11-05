import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import berry from "../assets/float/berry.webp";
import citrus from "../assets/float/citrus.webp";
import mint from "../assets/float/mint.webp";

const CANS = [
  { id: "mint", src: mint },
  { id: "berry", src: berry },
  { id: "citrus", src: citrus },
] as const;

export function FloatingSamples() {
  const { t } = useTranslation();
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sync = () => stage.classList.toggle("is-paused", document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return (
    <section className="vk-float" aria-label={t("home.floatTitle")}>
      <div ref={stageRef} className="vk-float-stage">
        {CANS.map((can) => (
          <div key={can.id} className={`vk-can vk-can-${can.id}`}>
            <span className="vk-can-glow" />
            <img src={can.src} alt="" draggable={false} />
            <span className="vk-can-shadow" />
          </div>
        ))}
      </div>
      <p className="vk-float-note">{t("home.floatNote")}</p>
    </section>
  );
}
