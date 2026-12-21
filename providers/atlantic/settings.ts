import { ProviderContext, SettingsField } from "../types";

// Atlantic settings. Catalog/meta/episodes come from the site's
// TMDB proxy worker (db.hls.lol, published in the site bundle);
// streams resolve via the site's "Stellar" source (vixsrc.to)
// with Jennifer/Zendaya fallbacks by TMDB id (see stream.ts).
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
      label: "Atlantic Base URL Override",
      description:
        "Leave empty for https://atlantic.st (used for post/web links). Set this only if the site moves to a different domain (e.g. https://atlantic.bz).",
      placeholder: "https://atlantic.st",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Proxy Base URL Override",
      description:
        "Base of the TMDB proxy used for catalog/search/meta/episodes. Leave empty for the proxy published in the Atlantic bundle (db.hls.lol).",
      placeholder: "https://db.hls.lol",
      defaultValue: "",
    },
  ];
};
