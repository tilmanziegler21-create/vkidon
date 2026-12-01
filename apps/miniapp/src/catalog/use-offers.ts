import { type CityId, type CityOffer } from "@vkidon/domain";
import { useQuery } from "@tanstack/react-query";
import { apiEnabled, fetchCatalog } from "../api";
import { storefrontOffers } from "../storefront/tins";

export function useCityCatalog(cityId: CityId): {
  preview: boolean;
  items: CityOffer[];
  loading: boolean;
  error: boolean;
  reload: () => void;
} {
  const remote = apiEnabled();
  const query = useQuery({
    queryKey: ["catalog", cityId],
    queryFn: () => fetchCatalog(cityId),
    enabled: remote,
  });
  if (!remote) {
    return { preview: false, items: storefrontOffers(cityId), loading: false, error: false, reload: () => undefined };
  }
  return {
    preview: query.data?.preview ?? false,
    items: query.data?.items ?? [],
    loading: query.isLoading,
    error: query.isError,
    reload: () => {
      void query.refetch();
    },
  };
}
