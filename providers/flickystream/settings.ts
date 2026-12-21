import { ProviderContext, SettingsField } from "../types";

// Flickystream settings. Catalog/search/meta/episodes use TMDB
// directly (as the SPA itself does); streams resolve by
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
        "Leave empty for https://watch.flickystream.net (used for post/web links). Set this only if the site moves to a different domain (e.g. watch.flickystream.dpdns.org).",
      placeholder: "https://watch.flickystream.net",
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
