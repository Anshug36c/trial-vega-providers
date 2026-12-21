import { ProviderContext, SettingsField } from "../types";

// Dulo settings. Catalog shelves come from TMDB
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
        "Leave empty for https://dulo.foo (used for post/web links). Set this only if the site moves to a different domain .",
      placeholder: "https://dulo.foo",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Dulo API Base URL Override",
      description:
        "Leave empty for https://epfopf2vba.chandlerjaramillojxcs.workers.dev/3 (the TMDB proxy /3 API: search, detail, seasons). Set this only if the API moves to a different host.",
      placeholder: "https://epfopf2vba.chandlerjaramillojxcs.workers.dev/3",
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
        "Leave empty for https://epfopf2vba.chandlerjaramillojxcs.workers.dev (the site's TMDB proxy, used for catalog shelves). Set this only to point them at official TMDB or another mirror.",
      placeholder: "https://epfopf2vba.chandlerjaramillojxcs.workers.dev",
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
