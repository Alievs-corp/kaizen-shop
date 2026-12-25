"use client";

import { SearchNormal1 } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounced } from "@/hooks/use-debounced";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useChangeProductRequestStatusMutation } from "@/lib/admin/api/product-requests";
import { useGetProductsQuery } from "@/lib/admin/api/products";
import { formatCount } from "@/lib/admin/format";
import { textOf } from "@/lib/admin/text";
import type { AdminProductRequest } from "@/lib/admin/types";
import { formatPrice } from "@/lib/money";

const choiceCount = 8;

export function FulfilDialog({ request, onClose }: { request: AdminProductRequest; onClose: () => void }) {
  const [changeStatus] = useChangeProductRequestStatusMutation();
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const query = useDebounced(search.trim(), 300);
  const { data, error, isFetching, refetch } = useGetProductsQuery({
    q: query,
    category: "",
    status: "ACTIVE",
    sort: null,
    page: 0,
    size: choiceCount,
  });
  const products = data?.content ?? [];

  async function confirm() {
    if (!products.some((product) => product.id === productId)) return "Satışda olan məhsulu seçin.";
    try {
      await changeStatus({ id: request.id, status: "FULFILLED", productId }).unwrap();
    } catch (failure) {
      if (isAdminApiError(failure) && failure.fields.productId) return "Bu məhsul satışda deyil. Başqasını seçin.";
      if (isAdminApiError(failure) && failure.status === 409) return "Bu istək artıq bağlanıb.";
      return describeError(failure);
    }
    toast.success(`«${request.name}» satışda kimi qeyd olundu.`);
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${request.name}» satışdadır?`}
      description={`Səs verənlərin hamısına (${formatCount(request.voteCount)}) saytda bildiriş gedəcək. Bu addım geri qaytarılmır.`}
      confirmLabel="Təsdiqlə və bildir"
      onClose={onClose}
      onConfirm={confirm}
    >
      <label className="relative">
        <span className="sr-only">Məhsul axtar</span>
        <SearchNormal1 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Məhsul axtar"
          className="pl-9"
        />
      </label>
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-destructive">{describeError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Yenidən cəhd et
          </Button>
        </div>
      ) : (
        <fieldset aria-busy={isFetching} className="max-h-64 overflow-y-auto rounded-md border border-border">
          <legend className="sr-only">Satışda olan məhsul</legend>
          {data === undefined ? <Skeleton className="m-3 h-20" /> : null}
          {data && products.length === 0 ? (
            <p className="p-3 text-muted-foreground">Aktiv məhsul tapılmadı. Əvvəl məhsulu əlavə edib aktivləşdirin.</p>
          ) : null}
          {products.map((product) => (
            <label
              key={product.id}
              className="flex min-h-10 cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-0 hover:bg-mist has-checked:bg-mist has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset"
            >
              <input
                type="radio"
                name="fulfilled-product"
                value={product.id}
                checked={product.id === productId}
                onChange={() => setProductId(product.id)}
                className="size-4 shrink-0 accent-cobalt"
              />
              <span className="min-w-0 flex-1 break-words">{textOf(product.name)}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{formatPrice(product.price)}</span>
            </label>
          ))}
        </fieldset>
      )}
    </ConfirmDialog>
  );
}
