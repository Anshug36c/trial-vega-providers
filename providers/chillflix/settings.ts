import { ProviderContext, SettingsField } from "../types";

// Chillflix settings. Catalog/search come from the site API
// (www.chillflix.lol/api), meta/episodes from TMDB directly,
// and streams from the site's cinepro player backend
// (www.chillflix.pw) — see stream.ts.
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
        "Leave empty for https://www.chillflix.lol (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://www.chillflix.lol",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Chillflix API Base URL Override",
      description:
        "Leave empty for https://www.chillflix.lol/api (the site's catalog/search API). Set this only if the API moves to a different host.",
      placeholder: "https://www.chillflix.lol/api",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "Player Backend Base URL Override",
      description:
        "Leave empty for https://www.chillflix.pw (the site's cinepro player backend that resolves streams). Set this only if the player moves to a different host.",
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
