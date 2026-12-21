import { ProviderContext, SettingsField } from "../types";

// VaultPlayer settings. Catalog/search/meta/episodes use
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
        "Leave empty for https://vaultplayer.st (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://vaultplayer.co.uk",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "VaultPlayer TMDB Proxy Base URL Override",
      description:
        "Leave empty for https://vaultplayer.co.uk/tmdb_proxy.php (the site TMDB passthrough proxy: catalog, search, detail, seasons). Set this only to point at a proxy mirror.",
      placeholder: "https://vaultplayer.co.uk/tmdb_proxy.php",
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
