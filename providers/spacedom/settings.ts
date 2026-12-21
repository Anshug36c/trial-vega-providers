import { ProviderContext, SettingsField } from "../types";

// Spacedom settings. Catalog/meta/episodes and streams come
// from the site's own API (https://api.spacedom.fun/api);
// streams resolve through its /direct/{server}/... endpoint
// (see stream.ts).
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
        "Attach subtitle tracks offered by the streaming servers (served from the Spacedom API) when present.",
      defaultValue: true,
    },
    {
      key: "siteBaseUrl",
      type: "text",
      label: "Site Base URL Override",
      description:
        "Leave empty for https://spacedom.live (used for post/web links). Set this only if the site moves to a different domain.",
      placeholder: "https://spacedom.live",
      defaultValue: "",
    },
    {
      key: "apiBaseUrl",
      type: "text",
      label: "Spacedom API Base URL Override",
      description:
        "Leave empty for https://api.spacedom.fun/api (the site's backend API for catalog/meta/episodes/streams). Set this only if the API moves to a different host.",
      placeholder: "https://api.spacedom.fun/api",
      defaultValue: "",
    },
  ];
};
