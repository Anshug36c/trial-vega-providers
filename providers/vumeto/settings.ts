import { ProviderContext, SettingsField } from "../types";

// Vumeto settings. Defaults match the verified-live player behavior
// (2026-12-21): Astra (stream-library) and Kumo's directUrl HLS are
// publicly playable; everything relay-locked behind the player
// iframe is opt-in.
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "enableRelayServers",
      type: "toggle",
      label: "Enable Player-Relay Servers",
      description:
        "Adds Vega (vidy-miami), Orion (moviebox-0930 mp4s) and Flux (streamm4u). Their media URLs are locked to the Vumeto player iframe (403 outside it) and Kumo's relay subtitles are skipped — enable only if your player can handle iframe-relayed media.",
      defaultValue: false,
    },
    {
      key: "enableAnimeEmbeds",
      type: "toggle",
      label: "Enable Anime Embeds (Zen · Anime)",
      description:
        "For anime titles, also return AniEmbed sub/dub embed pages as webview streams. These are pages, not direct media files.",
      defaultValue: false,
    },
    {
      key: "enableHindiAudio",
      type: "toggle",
      label: "Enable Kumo Hindi Audio",
      description:
        "When Kumo (uwu) advertises a Hindi audio option, also resolve and append the Hindi-dubbed HLS source.",
      defaultValue: false,
    },
    {
      key: "includeSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach subtitle tracks that are publicly playable (non-relay). Relay-locked subtitle URLs are always skipped.",
      defaultValue: true,
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Site Base URL Override",
      description:
        "Leave empty for https://vumeto.live (the /api/* JSON endpoints and /catalog.json). Set this only if the site moves.",
      placeholder: "https://vumeto.live",
      defaultValue: "",
    },
    {
      key: "playerBaseUrl",
      type: "text",
      label: "Player Base URL Override",
      description:
        "Leave empty for https://player.vumeto.live (embed pages + /_player/resolve). Set this only if the player host moves.",
      placeholder: "https://player.vumeto.live",
      defaultValue: "",
    },
    {
      key: "tmdbBaseUrl",
      type: "text",
      label: "TMDB Proxy Base URL Override",
      description:
        "Used only to look up the IMDb id for meta. Leave empty for https://db.wecollege.net/3.",
      placeholder: "https://db.wecollege.net/3",
      defaultValue: "",
    },
  ];
};
