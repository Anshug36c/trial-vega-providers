import { ProviderContext, SettingsField } from "../types";

// MoanaTV settings. Catalog/search/meta/episodes come from
// the site TMDB proxy (stream.lfmx.app/api/tmdb), streams
// from the rivestream scrapper (citadel/vanguard) with the
// farm cinepro backend as fallback — see stream.ts.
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
        "Leave empty for https://moanatv.lfmx.app (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://moanatv.lfmx.app",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "MoanaTV API Base URL Override",
      description:
        "Leave empty for https://stream.lfmx.app/api (the site's TMDB proxy base; catalog/search/meta/episodes are fetched as /tmdb?path=...). Set this only if the API moves to a different host.",
      placeholder: "https://stream.lfmx.app/api",
      defaultValue: "",
    },
    {
      key: "scrapperBaseUrl",
      type: "text",
      label: "Rivestream Scrapper Base URL Override",
      description:
        "Leave empty for https://scrapper.rivestream.app (the scrapper backend the site's player queries for Citadel/Vanguard sources). Set this only if it moves to a different host.",
      placeholder: "https://scrapper.rivestream.app",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "CinePro Fallback Base URL Override",
      description:
        "Fallback stream backend used when the scrapper returns no sources. Leave empty for https://www.chillflix.pw (the sister site's cinepro backend).",
      placeholder: "https://www.chillflix.pw",
      defaultValue: "",
    },
  ];
};
