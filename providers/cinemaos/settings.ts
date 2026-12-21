import { ProviderContext, SettingsField } from "../types";

// CinemaOS settings. Catalog/search/meta/episodes use
// the site's keyless TMDB proxy; streams resolve by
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
        "Leave empty for https://cinemaos.in (used for post/web links). Set this only if the site moves to a different domain (mirrors: cinemaos.top, cinemaos.cx).",
      placeholder: "https://cinemaos.in",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "CinemaOS TMDB Proxy Base URL Override",
      description:
        "Leave empty for https://cinemaos.in/api (the site's action proxy: tmdb?action=discover|search|details|season). Set this only if the API moves to a different host.",
      placeholder: "https://cinemaos.in/api",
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
