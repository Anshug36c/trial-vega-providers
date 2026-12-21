import { ProviderContext, SettingsField } from "../types";

// SweetFox settings. Catalog/meta/episodes come from TMDB
// directly (official API; the site fetches its api_key at
// runtime from a public freekeys file, mirrored in shared.ts
// with a bundled-key fallback); streams resolve through the
// Jennifer/Zendaya backends by TMDB id (see stream.ts).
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
      label: "SweetFox Base URL Override",
      description:
        "Leave empty for https://sweetfox.st (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://sweetfox.st",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org (official TMDB API). Set this only to point catalog/meta/episodes at a TMDB proxy mirror.",
      placeholder: "https://api.themoviedb.org",
      defaultValue: "",
    },
    {
      key: "tmdbApiKey",
      type: "text",
      label: "TMDB API Key Override",
      description:
        "Leave empty to use the runtime freekeys lookup (same as the site) with a bundled-key fallback. Set your own TMDB api_key (v3) to override both.",
      placeholder: "",
      defaultValue: "",
    },
  ];
};
