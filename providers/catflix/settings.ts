import { ProviderContext, SettingsField } from "../types";

// Catflix settings. Catalog/meta/episodes come from the site's
// TMDB proxy worker (published in catflix.mov/config.js); streams
// resolve through the Jennifer/Zendaya backends by TMDB id (see
// stream.ts for why the site's own signed scraper layer is not
// driven).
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
        "Attach WebVTT subtitle tracks offered by the streaming servers (Jennifer's English VTT when present).",
      defaultValue: true,
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Catflix Base URL Override",
      description:
        "Leave empty for https://catflix.mov (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://catflix.mov",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Proxy Base URL Override",
      description:
        "Base of the TMDB proxy worker used for catalog/search/meta/episodes. Leave empty for the proxy published in catflix.mov/config.js (epfopf2vba.chandlerjaramillojxcs.workers.dev).",
      placeholder: "https://epfopf2vba.chandlerjaramillojxcs.workers.dev",
      defaultValue: "",
    },
  ];
};
