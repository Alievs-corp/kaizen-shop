import type { PaginationState, SortingState } from "@tanstack/react-table";
import { useState } from "react";

import { useDebounced } from "./use-debounced";

type Updater<Value> = Value | ((previous: Value) => Value);

export type ListState = {
  search: string;
  query: string;
  setSearch: (value: string) => void;
  sorting: SortingState;
  setSorting: (updater: Updater<SortingState>) => void;
  pagination: PaginationState;
  setPagination: (updater: Updater<PaginationState>) => void;
  resetPage: () => void;
};

export function useListState(defaults: { sorting?: SortingState; pageSize?: number } = {}): ListState {
  const [search, setSearchValue] = useState("");
  const [sorting, setSortingValue] = useState<SortingState>(defaults.sorting ?? []);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaults.pageSize ?? 20,
  });
  const query = useDebounced(search.trim(), 300);

  function resetPage() {
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
  }

  return {
    search,
    query,
    setSearch(value) {
      setSearchValue(value);
      resetPage();
    },
    sorting,
    setSorting(updater) {
      setSortingValue(updater);
      resetPage();
    },
    pagination,
    setPagination,
    resetPage,
  };
}
