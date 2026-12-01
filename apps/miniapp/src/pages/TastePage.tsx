import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { TINS, type TinTaste } from "../storefront/tins";

const STRENGTHS = [10, 20, 30, 50, 70] as const;
const TASTES: TinTaste[] = ["sweet", "mint", "sour", "neutral"];

export function TastePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [strength, setStrength] = useState<number | null>(null);
  const [taste, setTaste] = useState<TinTaste | null>(null);
  const [shown, setShown] = useState(false);
  const ready = strength !== null && taste !== null;
  const matches = TINS.filter((tin) => tin.taste === taste && tin.strengthMg === strength);

  return (
    <div className="vk-shop">
      <button type="button" className="vk-back" onClick={() => navigate(-1)}>
        {t("shop.back")}
      </button>
      <div className="vk-quiz-head">
        <h1>{t("shop.quizTitle")}</h1>
        <p>{t("shop.quizText")}</p>
        <div className="vk-quiz-steps" aria-hidden="true">
          <span className={strength !== null ? "is-on" : ""}>1</span>
          <i />
          <span className={taste !== null ? "is-on" : ""}>2</span>
        </div>
      </div>

      <section className="vk-quiz-card">
        <h2>{t("shop.quizStrength")}</h2>
        <div className="vk-strength-pills">
          {STRENGTHS.map((mg) => (
            <button
              key={mg}
              type="button"
              className={strength === mg ? "is-on" : ""}
              aria-pressed={strength === mg}
              onClick={() => {
                setStrength(mg);
                setShown(false);
              }}
            >
              {t("shop.mg", { value: mg })}
            </button>
          ))}
        </div>
      </section>

      <section className="vk-quiz-card">
        <h2>{t("shop.quizTaste")}</h2>
        <div className="vk-taste-grid">
          {TASTES.map((item) => (
            <button
              key={item}
              type="button"
              className={taste === item ? "is-on" : ""}
              aria-pressed={taste === item}
              onClick={() => {
                setTaste(item);
                setShown(false);
              }}
            >
              {t(`shop.taste.${item}`)}
            </button>
          ))}
        </div>
      </section>

      {ready ? (
        <p className="vk-quiz-picked">
          {t("shop.picked", { strength: t("shop.mg", { value: strength }), taste: t(`shop.taste.${taste}`) })}
        </p>
      ) : null}

      <button type="button" className="vk-slide-more" disabled={!ready} onClick={() => setShown(true)}>
        {t("shop.showMatches")}
      </button>
      <button type="button" className="vk-quiz-skip" onClick={() => navigate("/")}>
        {t("shop.skip")}
      </button>

      {shown ? (
        matches.length > 0 ? (
          <div className="vk-tin-grid">
            {matches.map((tin) => (
              <Link key={tin.id} className="vk-tin-card" to={`/product/${tin.id}`}>
                <span className="vk-tin-photo">
                  <img src={tin.image} alt="" />
                </span>
                <strong>{tin.brand}</strong>
                <em>{tin.name}</em>
              </Link>
            ))}
          </div>
        ) : (
          <p className="vk-quiz-empty">{t("shop.noMatch")}</p>
        )
      ) : null}
    </div>
  );
}
