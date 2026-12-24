import type { Metadata } from "next";
import { Call, Clock, Location } from "iconsax-reactjs";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ComingSoon } from "@/components/store/coming-soon";
import { getBranches } from "@/lib/api/store";

export async function generateMetadata({ params }: PageProps<"/[locale]/branches">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "soon.branches" });
  return { title: t("title") };
}

export default async function BranchesPage({ params }: PageProps<"/[locale]/branches">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const branches = await getBranches(locale);

  return (
    <>
      <ComingSoon page="branches" accent="mint" kana="ショップ" />
      {branches.length > 0 && (
        <ul className="wrap grid gap-4 py-12 md:grid-cols-2">
          {branches.map((branch, index) => (
            <li key={branch.id} className="reveal cel bg-paper p-5" style={{ ["--i" as string]: index }}>
              <h2 className="display text-3xl">{branch.name}</h2>
              <p className="mt-3 flex items-center gap-2 font-medium">
                <Location size={18} />
                {[branch.address, branch.city].filter(Boolean).join(", ")}
              </p>
              {branch.openingHours && (
                <p className="mt-1 flex items-center gap-2 font-medium">
                  <Clock size={18} />
                  {branch.openingHours}
                </p>
              )}
              {branch.phone && (
                <a href={`tel:${branch.phone}`} className="mt-1 flex items-center gap-2 font-extrabold">
                  <Call size={18} />
                  {branch.phone}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
