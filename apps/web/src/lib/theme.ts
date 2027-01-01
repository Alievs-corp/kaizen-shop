export type Theme = "light" | "dark";

export const themeKey = "kaizen-theme";
export const darkQuery = "(prefers-color-scheme: dark)";

export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

export const themeScript = `(()=>{let s=null;try{s=localStorage.getItem("${themeKey}")}catch{}document.documentElement.dataset.theme=s==="light"||s==="dark"?s:matchMedia("${darkQuery}").matches?"dark":"light"})()`;
