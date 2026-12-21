import { ProviderContext, SettingsField } from "../types";

// CorsFlix settings. Catalog shelves come from TMDB
// directly; search/meta/episodes from the site's keyless
// TMDB-proxy API; streams resolve by TMDB id (cinepro
// primary, Jennifer/Zendaya fallback) — see stream.ts.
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
        "Leave empty for https://watch.corsflix.net (used for post/web links). Set this only if the site moves to a different domain (e.g. watch.corsflix.dpdns.org).",
      placeholder: "https://watch.corsflix.net",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "CorsFlix API Base URL Override",
      description:
        "Leave empty for https://watch.corsflix.net/api (the site's TMDB-proxy API: search, detail, seasons). Set this only if the API moves to a different host.",
      placeholder: "https://watch.corsflix.net/api",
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
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org (official TMDB API, used for catalog shelves). Set this only to point them at a TMDB proxy mirror.",
      placeholder: "https://api.themoviedb.org",
      defaultValue: "",
    },
    {
      key: "tmdbApiKey",
      type: "text",
      label: "TMDB API Key Override",
      description:
        "Leave empty to use the bundled public key. Set your own TMDB api_key (v3) to override it.",
      placeholder: "",
      defaultValue: "",
    },
  ];
};
