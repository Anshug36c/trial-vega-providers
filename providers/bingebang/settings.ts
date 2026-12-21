import { ProviderContext, SettingsField } from "../types";

// BingeBang settings. Catalog/meta/episodes come from the
// site API (same-origin /api on bingebang.sx). Streams
// resolve the title to a TMDB id and use the public
// Jennifer/Zendaya backends (see stream.ts for why the site's
// own player/downloads (Cloudflare challenge + Turnstile)
// are not driven).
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
      key: "siteBaseUrl",
      type: "text",
      label: "Site Base URL Override",
      description:
        "Leave empty for https://bingebang.sx (used for post/web links). Set this only if the site moves to a different domain (e.g. https://bingebang.club).",
      placeholder: "https://bingebang.sx",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "BingeBang API Base URL Override",
      description:
        "Leave empty for https://bingebang.sx/api (the site's same-origin API). Set this only if the API moves to a different host.",
      placeholder: "https://bingebang.sx/api",
      defaultValue: "",
    },
    {
      key: "tmdbApiKey",
      type: "text",
      label: "TMDB API Key (for stream resolution)",
      description:
        "BingeBang titles use internal ids, so streams are resolved by searching TMDB by title+year. Leave empty to use the bundled public key; set your own TMDB api_key (v3) to override it.",
      placeholder: "",
      defaultValue: "",
    },
  ];
};
