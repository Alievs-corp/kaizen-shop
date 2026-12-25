"use client";

import { Note } from "iconsax-reactjs";

import { RecordEditor } from "@/components/admin/record-form";
import { useGetNewsQuery } from "@/lib/admin/api/activity";

import { NewsForm } from "./news-form";

export function NewsEditor({ id }: { id?: string }) {
  const query = useGetNewsQuery(undefined, { refetchOnMountOrArgChange: true });
  return (
    <RecordEditor id={id} query={query} icon={Note} missing="Xəbər tapılmadı" listPath="/admin/news">
      {(post, onRemoved) => <NewsForm key={post?.id ?? "new"} post={post} onRemoved={onRemoved} />}
    </RecordEditor>
  );
}
