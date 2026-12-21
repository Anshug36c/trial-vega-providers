import { ProviderContext, SettingsField } from "../types";

// Racz settings. Defaults match the verified-live server behavior:
//   Miami / Boise (multi-quality incl. 2160p) and Seattle are probed
//   by default. The extra US city servers and the foreign-language
//   servers (German/French/Hindi/Spanish dubs) are opt-in.
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "enableExtraServers",
      type: "toggle",
      label: "Enable Extra US Servers",
      description:
        "Adds Phoenix, Nashville, Chicago, Portland, Reno, Oakland, Austin (English) and Vegas. These usually offer a single auto-quality HLS stream, but are useful backups when Miami/Boise/Seattle are down.",
      defaultValue: false,
    },
    {
      key: "enableForeignServers",
      type: "toggle",
      label: "Enable Foreign-Language Servers",
      description:
        "Adds Munich and Berlin (German), Paris (French), Delhi (Hindi) and Cancun (Spanish). Berlin looks titles up on a German index and fails for many titles.",
      defaultValue: false,
    },
    {
      key: "includeSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach VTT/SRT subtitle tracks returned by each server (Miami/Boise return a full multi-language VTT set).",
      defaultValue: true,
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Proxy Base URL Override",
      description:
        "Leave empty for https://db.wecollege.net/3 (powers catalog, search, detail and episode APIs). Set this only if the proxy moves.",
      placeholder: "https://db.wecollege.net/3",
      defaultValue: "",
    },
    {
      key: "streamApiUrl",
      type: "text",
      label: "Stream API URL Override",
      description:
        "Leave empty for https://api.wecollege.net (the /seed + /{city}/sources endpoints). Set this only if the stream API moves.",
      placeholder: "https://api.wecollege.net",
      defaultValue: "",
    },
  ];
};
