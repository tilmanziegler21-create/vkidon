import { cityOffers, type CityId, type CityOffer } from "@vkidon/domain";
import { useQuery } from "@tanstack/react-query";
import { apiEnabled, fetchCatalog } from "../api";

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
    return { preview: true, items: cityOffers(cityId), loading: false, error: false, reload: () => undefined };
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
