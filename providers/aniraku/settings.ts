import { ProviderContext, SettingsField } from "../types";

// Settings exposed in Vega's Provider Settings UI.
// Values are persisted by Vega into providerContext.kvStore under these
// exact keys and read back in meta.ts / episodes.ts / stream.ts (all
// reads are guarded, so CLI testing without a kvStore still works).
export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "preferredLang",
      type: "select",
      label: "Preferred Audio",
      description:
        "Subbed or dubbed streams to load by default. Episode links are generated with this setting — change it and reopen the title if streams are in the wrong language.",
      options: [
        { label: "Sub (Japanese audio + subtitles)", value: "sub" },
        { label: "Dub (English audio)", value: "dub" },
      ],
      defaultValue: "sub",
    },
    {
      key: "includeSubtitles",
      type: "toggle",
      label: "Attach Subtitles When Available",
      description:
        "Attach WebVTT/SRT subtitle tracks offered by each server. ASS-only subtitle sets (which Vega cannot render) are detected and skipped automatically.",
      defaultValue: true,
    },
    {
      key: "includeSkipTimes",
      type: "toggle",
      label: "Add Opening / Ending Skip Times",
      description:
        "Use AniSkip data (via the MyAnimeList ID) to add OP/ED skip intervals when available",
      defaultValue: true,
    },
    {
      key: "graphqlEndpoint",
      type: "text",
      label: "AniList GraphQL Endpoint Override",
      description:
        "Leave empty for the AniRaku mirror (graphql.aniraku.tech) with official AniList as fallback. Set a full URL only to use a different GraphQL endpoint.",
      placeholder: "https://graphql.aniraku.tech",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "AniRaku API Base URL Override",
      description:
        "Leave empty for https://api.aniraku.tech (episodes, servers and stream resolution).",
      placeholder: "https://api.aniraku.tech",
      defaultValue: "",
    },
  ];
};
