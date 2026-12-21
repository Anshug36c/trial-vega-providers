import { ProviderContext, SettingsField } from "../types";

// Watched settings. Catalog/search use the site's
// server actions; meta/episodes parse SSR flight data;
// streams resolve by
// TMDB id (cinepro primary, Jennifer/Zendaya fallback) —
// see stream.ts.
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
        "Leave empty for https://watched.cx (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://watched.cx",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Watched API Base URL Override",
      description:
        "Leave empty for https://watched.cx/api/tmdb (the site origin hosting the /movies and /shows server actions: catalog, search). Set this only if the proxy moves to a different host.",
      placeholder: "https://watched.cx/api/tmdb",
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
