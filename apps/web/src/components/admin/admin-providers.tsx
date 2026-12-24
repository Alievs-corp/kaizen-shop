"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { makeStore } from "@/lib/admin/store";

export function AdminProviders({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore);
  return (
    <Provider store={store}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </Provider>
  );
}
