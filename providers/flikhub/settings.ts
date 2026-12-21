import { ProviderContext, SettingsField } from "../types";

// FlikHub settings. Defaults are tuned for the verified-live backend
// behavior: the Jennifer (PunkFlix) and Zendaya (Yenime) servers are the
// most reliable; the FlikHub proxy servers (Berlin / Sadie Hindi) are
// intermittently down and are skipped unless explicitly enabled.
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "enableAnne",
      type: "toggle",
      label: "Enable Anne server (VidGold)",
      description:
        "Direct HLS mirror at q.vidgold.vip. Currently returns 404 ('not on bloodstone') for most titles — kept available in case it comes back.",
      defaultValue: false,
    },
    {
      key: "enableFlikhub",
      type: "toggle",
      label: "Enable FlikHub servers (Berlin / Sadie Hindi)",
      description:
        "Adds the Berlin and Sadie (Hindi) proxy servers. These are intermittently offline (upstream 502s) and only work with the Cinezo referer header, which the provider sends automatically.",
      defaultValue: false,
    },
    {
      key: "includeSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach WebVTT subtitle tracks offered by each server (Jennifer's English VTT; Sadie's multi-language VTT set on cache.vdrk.site when FlikHub is enabled).",
      defaultValue: true,
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "FlikHub Base URL Override",
      description:
        "Leave empty for https://flikhub.net (its /api/tmdb proxy powers catalog, search, detail and episode APIs). Set this only if the site moves to a different domain.",
      placeholder: "https://flikhub.net",
      defaultValue: "",
    },
  ];
};
