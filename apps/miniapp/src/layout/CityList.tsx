import { CITY_LIST, type CityId } from "@vkidon/domain";
import { Check } from "lucide-react";
import { cityLogos } from "../brand";
import { usePreferences } from "../preferences";

type CityListProps = {
  selectedLabel: string;
  onPicked?: (cityId: CityId) => void;
};

export function CityList({ selectedLabel, onPicked }: CityListProps) {
  const cityId = usePreferences((state) => state.cityId);
  const setCity = usePreferences((state) => state.setCity);

  return (
    <div className="vk-city-list vk-city-sheet">
      {CITY_LIST.map((city) => {
        const selected = city.id === cityId;
        return (
          <button
            key={city.id}
            type="button"
            className="vk-city"
            aria-pressed={selected}
            onClick={() => {
              setCity(city.id);
              onPicked?.(city.id);
            }}
          >
            <img className="vk-mark" src={cityLogos[city.id]} alt="" width={48} height={48} />
            <span>
              <span className="vk-city-name">{city.name}</span>
              <span className="vk-city-code">{city.code}</span>
            </span>
            <span className={selected ? "vk-city-check" : "vk-city-check is-empty"} aria-hidden>
              {selected ? <Check strokeWidth={2.4} /> : null}
            </span>
            <span className="vk-sr">{selected ? selectedLabel : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
