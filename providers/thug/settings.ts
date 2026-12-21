import { ProviderContext, SettingsField } from "../types";

// ThugTV settings. Catalog/search/meta/episodes use
// TMDB direct with the bundle JWT; streams resolve by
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
        "Leave empty for https://thugtv.cc (used for post/web links). Set this only if the site moves to a different domain (mirrors: thugtv.st, thugtv.online).",
      placeholder: "https://thugtv.cc",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "ThugTV TMDB API Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org/3 (TMDB API used with the bundle JWT: catalog, search, detail, seasons). Set this only to point at a proxy mirror.",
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
