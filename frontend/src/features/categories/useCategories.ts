import { api, unwrap, type Schemas } from "../../shared/api/client";
import { useQuery } from "../../shared/api/useQuery";

let cache: Promise<Schemas["Category"][]> | undefined;

function loadCategories(): Promise<Schemas["Category"][]> {
  cache ??= unwrap(api.GET("/categories")).catch((error: unknown) => {
    cache = undefined;
    throw error;
  });
  return cache;
}

export function useCategories(): {
  categories: Schemas["Category"][];
  loading: boolean;
  error?: unknown;
} {
  const { data, loading, error } = useQuery("categories", loadCategories);
  return { categories: data ?? [], loading, error };
}
