import { ProviderContext, SettingsField } from "../types";

// Bingr settings. Catalog/search/meta/episodes use
// the site's API (api.bingr.st); streams resolve by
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
        "Leave empty for https://bingr.st (used for post/web links). Set this only if the site moves to a different domain (mirrors: bingr.one, bingr.ac).",
      placeholder: "https://bingr.st",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Bingr API Base URL Override",
      description:
        "Leave empty for https://api.bingr.st/api (the site's API: discover, search, detail, episodes). Set this only if the API moves host (fallbacks: api.bingr.one, api.bingr.ac).",
      placeholder: "https://api.bingr.st/api",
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
