import { TickCircle } from "iconsax-reactjs";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { PendingModule } from "@/lib/admin/modules";

import { PageHeader } from "./page-header";

export function ModulePlaceholder({ pending }: { pending: PendingModule }) {
  const IconComponent = pending.icon;
  return (
    <>
      <PageHeader title={pending.title} />
      <section className="flex max-w-xl flex-col items-start gap-4 rounded-lg border-2 border-ink bg-card p-6 shadow-cel-sm">
        <IconComponent variant="Bulk" className="size-12 text-cobalt" aria-hidden="true" />
        <p className="text-base font-bold">Bu modul hələ hazırlanmayıb.</p>
        <p className="text-muted-foreground">Hazır olanda bu bölmədən aşağıdakılar idarə olunacaq:</p>
        <ul className="flex flex-col gap-2">
          {pending.manages.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <TickCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <Button asChild variant="outline">
          <Link href="/admin">İdarə panelinə qayıt</Link>
        </Button>
      </section>
    </>
  );
}
