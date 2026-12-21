import { ProviderContext, SettingsField } from "../types";

// Nxsha settings. Catalog/search/meta/episodes
// parse the SSR site pages (no JSON API); streams
// resolve by TMDB id (cinepro primary,
// Jennifer/Zendaya fallback) — see stream.ts.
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
        "Leave empty for https://web.nxsha.app (used for post/web links and page fetches). Set this only if the site moves to a different domain.",
      placeholder: "https://web.nxsha.app",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Site API Mirror Base URL Override",
      description:
        "Leave empty for https://web.nxsha.app (main site origin; list/detail/search pages are server-rendered HTML). Set this only to point at a mirror domain.",
      placeholder: "https://web.nxsha.app",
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
