"use client";

import { Danger, InfoCircle, Refresh2, TickCircle, Warning2 } from "iconsax-reactjs";
import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      icons={{
        success: <TickCircle variant="Bold" className="size-4 text-mint-deep" />,
        info: <InfoCircle variant="Bold" className="size-4 text-cobalt" />,
        warning: <Warning2 variant="Bold" className="size-4 text-sun-deep" />,
        error: <Danger variant="Bold" className="size-4 text-destructive" />,
        loading: <Refresh2 className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--ink)",
          "--border-radius": "var(--radius)",
        } as CSSProperties
      }
      toastOptions={{ classNames: { toast: "font-sans" } }}
      {...props}
    />
  );
}

export { Toaster };
