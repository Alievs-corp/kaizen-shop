"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { User } from "@/lib/api/types";

const ViewerContext = createContext<User | null>(null);

export function ViewerProvider({ user, children }: { user: User; children: ReactNode }) {
  return <ViewerContext value={user}>{children}</ViewerContext>;
}

export function useViewer(): User {
  const user = useContext(ViewerContext);
  if (!user) throw new Error("useViewer needs a ViewerProvider");
  return user;
}
