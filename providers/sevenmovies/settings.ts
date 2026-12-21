import { ProviderContext, SettingsField } from "../types";

// 7Movies settings. Defaults match the verified-live backend
// behavior (2026-12-21): Jennifer (PunkFlix HLS) and Zendaya (Yenime
// DASH) stream normally; the site's direct MKV files are appended
// as extra options and used on their own for downloads.
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  void providerContext;
  return [
    {
      key: "enableDirectFiles",
      type: "toggle",
      label: "Include Direct Files (4KHDHub MKVs)",
      description:
        "Also return the site's direct download files (presigned R2 .mkv links, Hindi+English multi-audio) alongside the streaming HLS/DASH sources. In download mode only these direct files are returned.",
      defaultValue: true,
    },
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
      label: "7Movies Base URL Override",
      description:
        "Leave empty for https://7movies.mn (discover/search/detail/episodes/downloads APIs). Set this only if the site moves to a different domain.",
      placeholder: "https://7movies.mn",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Proxy Base URL Override",
      description:
        "Used only to look up the IMDb id for series meta. Leave empty for https://db.wecollege.net/3.",
      placeholder: "https://db.wecollege.net/3",
      defaultValue: "",
    },
  ];
};
