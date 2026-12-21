import { ProviderContext, SettingsField } from "../types";

// Nexa settings. Rail shelves come from the site
// backend; anime/genre shelves, search, meta and
// episodes from TMDB directly; streams resolve by TMDB
// id (cinepro primary, Jennifer/Zendaya fallback) —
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
        "Leave empty for https://nexa.mov (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://nexa.mov",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Nexa Backend Base URL Override",
      description:
        "Leave empty for https://backend.nexa.mov/v1 (rail catalog API). Set this only if the backend moves to a different host (fallback origin exists).",
      placeholder: "https://backend.nexa.mov/v1",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "CinePro Fallback Base URL Override",
      description:
        "Primary stream backend (the site's own playback loads a remote WASM sources runtime behind an encrypted session). Leave empty for https://www.chillflix.pw (the sister site's cinepro backend).",
      placeholder: "https://www.chillflix.pw",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Base URL Override",
      description:
        "Leave empty for https://api.themoviedb.org (official TMDB API, used for anime/genre shelves, search, meta and episodes). Set this only to point them at a TMDB proxy mirror.",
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
