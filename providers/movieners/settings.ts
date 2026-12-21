import { ProviderContext, SettingsField } from "../types";

// MovieNerds settings. Catalog/search/meta/episodes use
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
        "Leave empty for https://movienerds.site (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://movienerds.site",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "MovieNerds TMDB Proxy Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org/3 (TMDB API used with the bundle api_key: catalog, search, detail, seasons). Set this only to point at a proxy mirror.",
      placeholder: "https://api.themoviedb.org/3",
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
