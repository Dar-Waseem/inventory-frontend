import { QueryClient, keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, query } from "./api";

// One cache for the whole app. TanStack Query keeps every API answer here,
// so going back to a page shows it instantly and refreshes it in the background.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data counts as fresh for 30 seconds. After that it is fetched again
      // when a page that shows it opens, or when you come back to the tab.
      staleTime: 30_000,
      // Try again twice when the server fails or can't be reached. 4xx answers
      // (not found, not logged in, bad input) won't change by asking again.
      retry: (failureCount, error) => failureCount < 2 && !(error.status >= 400 && error.status < 500),
    },
  },
});

// Every cached answer has a key. Keys that start the same can be refreshed
// together: ["products"] covers every product list and every product page.
export const keys = {
  products: (params) => ["products", "list", params],
  allProducts: ["products", "all"],
  movementsSince: (from) => ["stock", "since", from],
  product: (id) => ["products", "detail", String(id)],
  history: (params) => ["stock", "history", params],
  lowStock: ["stock", "low"],
  summary: ["summary"],
  categories: ["categories"],
  suppliers: ["suppliers"],
};

// TanStack Query passes an AbortSignal, so a request nobody needs any more
// (you typed another letter in the search box, or left the page) is cancelled.
const get = (path) => ({ signal }) => api(path, { signal });

// ---------- Reading ----------

export function useProducts(params) {
  return useQuery({
    queryKey: keys.products(params),
    queryFn: get(`/products${query(params)}`),
    placeholderData: keepPreviousData, // keep showing the current page while the next one loads
  });
}

export function useProduct(id) {
  return useQuery({ queryKey: keys.product(id), queryFn: get(`/products/${id}`) });
}

export function useHistory(params) {
  return useQuery({
    queryKey: keys.history(params),
    queryFn: get(`/stock/history${query(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useLowStock() {
  return useQuery({ queryKey: keys.lowStock, queryFn: get("/stock/low") });
}

export function useSummary() {
  return useQuery({ queryKey: keys.summary, queryFn: get("/inventory/summary") });
}

// The API pages its lists (at most 100 per page), but the dashboard needs whole
// lists to add things up. Read page 1, then the remaining pages in parallel, up
// to maxPages. `complete` is false when there were more rows than that.
const PAGE_SIZE = 100;
async function getAll(path, params, signal, maxPages) {
  const page = (n) => api(`${path}${query({ ...params, limit: PAGE_SIZE, page: n })}`, { signal });
  const first = await page(1);
  const pages = Math.min(Math.ceil(first.total / PAGE_SIZE), maxPages);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 2)));
  const data = [first, ...rest].flatMap((r) => r.data);
  return { data, total: first.total, complete: data.length >= first.total };
}

// Every product (up to 1,000), for the dashboard's stock health and value by category.
export function useAllProducts() {
  return useQuery({ queryKey: keys.allProducts, queryFn: ({ signal }) => getAll("/products", {}, signal, 10) });
}

// Every stock movement since `from` (an ISO time; up to 2,000), for the dashboard chart.
export function useMovementsSince(from) {
  return useQuery({
    queryKey: keys.movementsSince(from),
    queryFn: ({ signal }) => getAll("/stock/history", { from }, signal, 20),
    placeholderData: keepPreviousData, // keep the old chart on screen while another range loads
  });
}

export function useCategories() {
  return useQuery({ queryKey: keys.categories, queryFn: get("/categories") });
}

export function useSuppliers() {
  return useQuery({ queryKey: keys.suppliers, queryFn: get("/suppliers") });
}

// ---------- Changing ----------

// Adding, editing or deleting a product, or changing its stock, can change
// product lists, product pages, low stock, stock history and the dashboard
// totals. Mark all of them out of date; the ones on screen refetch right away.
function useRefreshInventory() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: ["products"] });
    client.invalidateQueries({ queryKey: ["stock"] });
    client.invalidateQueries({ queryKey: keys.summary });
  };
}

// Pass the product's id to edit it, or nothing to add a new one.
export function useSaveProduct(id) {
  const refresh = useRefreshInventory();
  return useMutation({
    mutationFn: (body) =>
      id ? api(`/products/${id}`, { method: "PUT", body }) : api("/products", { method: "POST", body }),
    onSuccess: refresh,
  });
}

export function useDeleteProduct() {
  const refresh = useRefreshInventory();
  return useMutation({
    mutationFn: (id) => api(`/products/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}

// direction is "in" (goods arrived) or "out" (goods sold).
export function useStockChange(direction) {
  const refresh = useRefreshInventory();
  return useMutation({
    mutationFn: (body) => api(`/stock/${direction}`, { method: "POST", body }),
    onSuccess: refresh,
  });
}

export function useCreateCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name) => api("/categories", { method: "POST", body: { name } }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.categories }),
  });
}

// The API refuses (409) while a product still uses the category or supplier,
// so deleting one never changes a product.
export function useDeleteCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id) => api(`/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.categories }),
  });
}

export function useCreateSupplier() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (supplier) => api("/suppliers", { method: "POST", body: supplier }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.suppliers }),
  });
}

export function useDeleteSupplier() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id) => api(`/suppliers/${id}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.suppliers }),
  });
}

// Reads a bill (image or PDF) on the server. Saves nothing: returns the
// items found so the user can check them first.
export function useScanBill() {
  return useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append("file", file);
      return api("/bills/scan", { method: "POST", body: form });
    },
  });
}

// Saves the reviewed bill: restocks existing products, creates new ones.
export function useImportBill() {
  const refresh = useRefreshInventory();
  return useMutation({
    mutationFn: (body) => api("/bills/import", { method: "POST", body }),
    onSuccess: refresh,
  });
}
