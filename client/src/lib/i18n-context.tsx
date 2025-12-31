import { createContext, useContext } from "react";

interface I18nContextType {
  locale: "ar" | "en";
  direction: "rtl" | "ltr";
}

const I18nContext = createContext<I18nContextType>({
  locale: "ar",
  direction: "rtl",
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const locale = "ar";
  const direction = "rtl";

  // Apply RTL to document
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
  }

  return (
    <I18nContext.Provider value={{ locale, direction }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
