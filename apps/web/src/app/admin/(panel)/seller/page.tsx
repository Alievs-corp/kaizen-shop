import { redirect } from "next/navigation";

import { homeFor } from "@/lib/admin/auth";

export default function SellerHomePage() {
  redirect(homeFor("SELLER"));
}
