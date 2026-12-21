import { ProviderContext, SettingsField } from "../types";

// Settings exposed in Vega's Provider Settings UI.
// Values are persisted by Vega into providerContext.kvStore under these
// exact keys and read back in posts.ts / meta.ts / stream.ts (all reads
// are guarded, so CLI testing without a kvStore still works).
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "preferredQuality",
      type: "select",
      label: "Preferred Streaming Quality",
      description: "Default streaming quality when multiple are available",
      options: [
        { label: "Auto (Best Available)", value: "auto" },
        { label: "1080p Full HD", value: "1080" },
        { label: "720p HD", value: "720" },
        { label: "480p SD", value: "480" },
        { label: "360p", value: "360" },
      ],
      defaultValue: "auto",
    },
    {
      key: "allowedResolutions",
      type: "multiselect",
      label: "Allowed Video Resolutions",
      description: "Choose video resolutions to include in streams list",
      options: [
        { label: "2160p (4K)", value: "2160" },
        { label: "1080p Full HD", value: "1080" },
        { label: "720p HD", value: "720" },
        { label: "480p SD", value: "480" },
        { label: "360p", value: "360" },
      ],
      defaultValue: ["2160", "1080", "720", "480", "360"],
    },
    {
      key: "autoSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach .srt/.vtt subtitle files found on the Internet Archive item to each stream",
      defaultValue: true,
    },
    {
      key: "excludeTrailers",
      type: "toggle",
      label: "Hide Trailers & Samples",
      description:
        "Do not list trailer/sample video files as separate parts or episodes",
      defaultValue: true,
    },
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Base URL",
      description:
        "Override https://archive.org only if archive.org is unreachable in your region",
      placeholder: "https://archive.org",
      defaultValue: "",
    },
  ];
};
