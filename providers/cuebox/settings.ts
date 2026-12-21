import { ProviderContext, SettingsField } from "../types";

// Cuebox settings. Catalog/search/meta/episodes come from
// the site catalog API (cuebox.tv/api/catalog); streams
// resolve by TMDB id through the cinepro backend with
// Jennifer/Zendaya fallbacks — see stream.ts.
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  void providerContext;
  return [
    {
      key: "includeSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach subtitle tracks offered by the streaming servers when present.",
      defaultValue: true,
    },
    {
      key: "siteBaseUrl",
      type: "text",
      label: "Site Base URL Override",
      description:
        "Leave empty for https://cuebox.tv (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://cuebox.tv",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Cuebox Catalog API Base URL Override",
      description:
        "Leave empty for https://cuebox.tv/api/catalog (the site's catalog API). Set this only if the API moves to a different host.",
      placeholder: "https://cuebox.tv/api/catalog",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "CinePro Fallback Base URL Override",
      description:
        "Primary stream backend (the site's own playback is iframe embeds only). Leave empty for https://www.chillflix.pw (the sister site's cinepro backend).",
      placeholder: "https://www.chillflix.pw",
      defaultValue: "",
    },
  ];
};
