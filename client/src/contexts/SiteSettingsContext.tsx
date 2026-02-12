import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";

interface SiteSettings {
  site_logo?: string;
  site_name?: string;
  color_navbar?: string;
  color_footer?: string;
  color_hadith_bg?: string;
  color_hadith_text?: string;
  color_primary?: string;
  color_accent?: string;
  feature_tts_enabled?: string;
  feature_quiz_enabled?: string;
  feature_dashboard_enabled?: string;
  home_message_it?: string;
  home_message_ar?: string;
  footer_copyright_it?: string;
  footer_copyright_ar?: string;
  footer_email?: string;
  footer_phone?: string;
  footer_address?: string;
  [key: string]: string | undefined;
}

const SiteSettingsContext = createContext<SiteSettings>({});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const { data: settings = {} } = useQuery<SiteSettings>({
    queryKey: ["/api/settings/public"],
    staleTime: 60000,
  });

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
