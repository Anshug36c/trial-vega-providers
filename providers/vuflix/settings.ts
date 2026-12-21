import { ProviderContext, SettingsField } from "../types";

// Vuflix settings. Catalog rows come from the site's SSR
// browse pages, search from its /api/search, meta/episodes
// from TMDB directly, and streams from the site's own
// player API with the farm cinepro backend as fallback —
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
        "Leave empty for https://vuflix.co (used for post/web links and the player API). Set this only if the site moves to a different domain.",
      placeholder: "https://vuflix.co",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Vuflix API Base URL Override",
      description:
        "Leave empty for https://vuflix.co/api (the site's search API). Set this only if the API moves to a different host.",
      placeholder: "https://vuflix.co/api",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "CinePro Fallback Base URL Override",
      description:
        "Fallback stream backend used when the site's own player returns no playable sources. Leave empty for https://www.chillflix.pw (the sister site's cinepro backend).",
      placeholder: "https://www.chillflix.pw",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org (official TMDB API, used for meta/episodes). Set this only to point meta/episodes at a TMDB proxy mirror.",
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
