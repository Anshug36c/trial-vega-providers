// Shared helpers for the MoanaTV provider.
//
// MoanaTV (moanatv.lfmx.app/beta; the moanatv.live domain
// sits behind a Cloudflare challenge) is a React SPA backed
// by https://stream.lfmx.app (verified live 2026-12-21):
//   GET /api/tmdb?path={tmdbPath}&language=en-US&{params}
//       (TMDB proxy used for catalog/search/meta/episodes)
// Watch routes use Hashids-encoded TMDB ids:
//   /movie/watch/{hashid}  /tv/watch/{hashid}
// (port of the site's codec below; bare numeric ids 404).
// Streams (stream.ts): the rivestream scrapper's citadel
// provider, with the farm cinepro backend as fallback.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "moanatv";
export const DEFAULT_BASE = "https://moanatv.lfmx.app";
export const DEFAULT_API_BASE = "https://stream.lfmx.app/api";
export const DEFAULT_SCRAPPER_BASE = "https://scrapper.rivestream.app";
export const DEFAULT_PLAYER_BASE = "https://www.chillflix.pw";
export const DEFAULT_TMDB_BASE = "https://api.themoviedb.org";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";

export async function kvGetString(
  providerContext: ProviderContext,
  key: string,
): Promise<string> {
  try {
    const v = await providerContext.kvStore?.get<string>(key);
    return typeof v === "string" ? v.trim() : "";
  } catch {
    return "";
  }
}

export async function getSiteBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "siteBaseUrl");
  return (override || DEFAULT_BASE).replace(/\/+$/, "");
}

export async function getPlayerBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "playerBaseUrl");
  return (override || DEFAULT_PLAYER_BASE).replace(/\/+$/, "");
}

export async function getApiBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "apiBaseUrl");
  return (override || DEFAULT_API_BASE).replace(/\/+$/, "");
}

export async function getScrapperBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "scrapperBaseUrl");
  return (override || DEFAULT_SCRAPPER_BASE).replace(/\/+$/, "");
}

export async function getBoolSetting(
  providerContext: ProviderContext,
  key: string,
  fallback: boolean,
): Promise<boolean> {
  try {
    const v = await providerContext.kvStore?.get<boolean>(key);
    return typeof v === "boolean" ? v : fallback;
  } catch {
    return fallback;
  }
}

// GET a TMDB path through the MoanaTV proxy:
//   GET {apiBase}/tmdb?path={tmdbPath}&language=en-US&{params}
// (mirrors the site's ke() helper; verified live 2026-12-21).
export async function proxyGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  tmdbPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const apiBase = await getApiBase(providerContext);
  const q = new URLSearchParams({
    path: tmdbPath.startsWith("/") ? tmdbPath : `/${tmdbPath}`,
    language: "en-US",
  });
  for (const [k, v] of Object.entries(params)) q.set(k, v);
  const url = `${apiBase}/tmdb?${q.toString()}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${DEFAULT_BASE}/`,
      Origin: DEFAULT_BASE,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
}

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(movie|tv)\/watch\/([A-Za-z0-9]+)(?:[?#].*)?$/);
  if (m) {
    const n = decodeWatchId(m[2]);
    return n === null
      ? null
      : { type: m[1] as MediaType, id: String(n) };
  }
  const b = link.match(
    /\/(movie|tv)\/(?:[^/?#]+\/)?(\d+)(?:[?#].*)?$/,
  );
  return b ? { type: b[1] as MediaType, id: b[2] } : null;
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  const seg = encodeWatchId(id);
  return kind === "tv"
    ? `${base}/tv/watch/${seg}`
    : `${base}/movie/watch/${seg}`;
}

export function movieStreamLink(id: string): string {
  return `moanatv:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `moanatv:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^moanatv:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (!m) return null;
  if (m[1] === "movie") {
    return m[4] ? null : { id: m[2] };
  }
  if (!m[3] || !m[4]) return null;
  return {
    id: m[2],
    season: parseInt(m[3], 10),
    episode: parseInt(m[4], 10),
  };
}

export function episodesMenuLink(id: string): string {
  return `moanatv:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

// --- Watch-id codec -----------------------------------------------------
// Faithful port of the site's Hashids-style codec (main.js:
// `new jA({ alphabet, minLength: 8 })`, single-number ids).
// The shuffled alphabet and blocklist-retry behaviour match
// the site exactly (verified against its own JS:
 // 693134 -> Qee0FA48, 1399 -> aj4tNvLS).
const HASHID_MIN_LENGTH = 8;
const HASHID_ALPHABET_RAW =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const HASHID_BLOCKLIST = new Set(
  "0rgasm 1d10t 1d1ot 1di0t 1diot 1eccacu10 1eccacu1o 1eccacul0 1eccaculo 1mbec11e 1mbec1le 1mbeci1e 1mbecile a11upat0 a11upato a1lupat0 a1lupato aand ah01e ah0le aho1e ahole al1upat0 al1upato allupat0 allupato ana1 ana1e anal anale anus arrapat0 arrapato arsch arse ass b00b b00be b01ata b0ceta b0iata b0ob b0obe b0sta b1tch b1te b1tte ba1atkar balatkar bastard0 bastardo batt0na battona bitch bite bitte bo0b bo0be bo1ata boceta boiata boob boobe bosta bran1age bran1er bran1ette bran1eur bran1euse branlage branler branlette branleur branleuse c0ck c0g110ne c0g11one c0g1i0ne c0g1ione c0gl10ne c0gl1one c0gli0ne c0glione c0na c0nnard c0nnasse c0nne c0u111es c0u11les c0u1l1es c0u1lles c0ui11es c0ui1les c0uil1es c0uilles c11t c11t0 c11to c1it c1it0 c1ito cabr0n cabra0 cabrao cabron caca cacca cacete cagante cagar cagare cagna cara1h0 cara1ho caracu10 caracu1o caracul0 caraculo caralh0 caralho cazz0 cazz1mma cazzata cazzimma cazzo ch00t1a ch00t1ya ch00tia ch00tiya ch0d ch0ot1a ch0ot1ya ch0otia ch0otiya ch1asse ch1avata ch1er ch1ng0 ch1ngadaz0s ch1ngadazos ch1ngader1ta ch1ngaderita ch1ngar ch1ngo ch1ngues ch1nk chatte chiasse chiavata chier ching0 chingadaz0s chingadazos chingader1ta chingaderita chingar chingo chingues chink cho0t1a cho0t1ya cho0tia cho0tiya chod choot1a choot1ya chootia chootiya cl1t cl1t0 cl1to clit clit0 clito cock cog110ne cog11one cog1i0ne cog1ione cogl10ne cogl1one cogli0ne coglione cona connard connasse conne cou111es cou11les cou1l1es cou1lles coui11es coui1les couil1es couilles cracker crap cu10 cu1att0ne cu1attone cu1er0 cu1ero cu1o cul0 culatt0ne culattone culer0 culero culo cum cunt d11d0 d11do d1ck d1ld0 d1ldo damn de1ch deich depp di1d0 di1do dick dild0 dildo dyke encu1e encule enema enf01re enf0ire enfo1re enfoire estup1d0 estup1do estupid0 estupido etr0n etron f0da f0der f0ttere f0tters1 f0ttersi f0tze f0utre f1ca f1cker f1ga fag fica ficker figa foda foder fottere fotters1 fottersi fotze foutre fr0c10 fr0c1o fr0ci0 fr0cio fr0sc10 fr0sc1o fr0sci0 fr0scio froc10 froc1o froci0 frocio frosc10 frosc1o frosci0 froscio fuck g00 g0o g0u1ne g0uine gandu go0 goo gou1ne gouine gr0gnasse grognasse haram1 harami haramzade hund1n hundin id10t id1ot idi0t idiot imbec11e imbec1le imbeci1e imbecile j1zz jerk jizz k1ke kam1ne kamine kike leccacu10 leccacu1o leccacul0 leccaculo m1erda m1gn0tta m1gnotta m1nch1a m1nchia m1st mam0n mamahuev0 mamahuevo mamon masturbat10n masturbat1on masturbate masturbati0n masturbation merd0s0 merd0so merda merde merdos0 merdoso mierda mign0tta mignotta minch1a minchia mist musch1 muschi n1gger neger negr0 negre negro nerch1a nerchia nigger orgasm p00p p011a p01la p0l1a p0lla p0mp1n0 p0mp1no p0mpin0 p0mpino p0op p0rca p0rn p0rra p0uff1asse p0uffiasse p1p1 p1pi p1r1a p1rla p1sc10 p1sc1o p1sci0 p1scio p1sser pa11e pa1le pal1e palle pane1e1r0 pane1e1ro pane1eir0 pane1eiro panele1r0 panele1ro paneleir0 paneleiro patakha pec0r1na pec0rina pecor1na pecorina pen1s pendej0 pendejo penis pip1 pipi pir1a pirla pisc10 pisc1o pisci0 piscio pisser po0p po11a po1la pol1a polla pomp1n0 pomp1no pompin0 pompino poop porca porn porra pouff1asse pouffiasse pr1ck prick pussy put1za puta puta1n putain pute putiza puttana queca r0mp1ba11e r0mp1ba1le r0mp1bal1e r0mp1balle r0mpiba11e r0mpiba1le r0mpibal1e r0mpiballe rand1 randi rape recch10ne recch1one recchi0ne recchione retard romp1ba11e romp1ba1le romp1bal1e romp1balle rompiba11e rompiba1le rompibal1e rompiballe ruff1an0 ruff1ano ruffian0 ruffiano s1ut sa10pe sa1aud sa1ope sacanagem sal0pe salaud salope saugnapf sb0rr0ne sb0rra sb0rrone sbattere sbatters1 sbattersi sborr0ne sborra sborrone sc0pare sc0pata sch1ampe sche1se sche1sse scheise scheisse schlampe schwachs1nn1g schwachs1nnig schwachsinn1g schwachsinnig schwanz scopare scopata sexy sh1t shit slut sp0mp1nare sp0mpinare spomp1nare spompinare str0nz0 str0nza str0nzo stronz0 stronza stronzo stup1d stupid succh1am1 succh1ami succhiam1 succhiami sucker t0pa tapette test1c1e test1cle testic1e testicle tette topa tr01a tr0ia tr0mbare tr1ng1er tr1ngler tring1er tringler tro1a troia trombare turd twat vaffancu10 vaffancu1o vaffancul0 vaffanculo vag1na vagina verdammt verga w1chsen wank wichsen x0ch0ta x0chota xana xoch0ta xochota z0cc01a z0cc0la z0cco1a z0ccola z1z1 z1zi ziz1 zizi zocc01a zocc0la zocco1a zoccola".split(" "),
);

function hashidShuffle(input: string): string {
  const n = input.split("");
  for (let r = 0, s = n.length - 1; s > 0; r++, s--) {
    const o =
      (r * s + n[r].codePointAt(0)! + n[s].codePointAt(0)!) % n.length;
    const tmp = n[r];
    n[r] = n[o];
    n[o] = tmp;
  }
  return n.join("");
}

const HASHID_ALPHABET = hashidShuffle(HASHID_ALPHABET_RAW);

function hashidIsBlocked(id: string): boolean {
  const n = id.toLowerCase();
  for (const r of HASHID_BLOCKLIST) {
    if (r.length > n.length) continue;
    if (n.length <= 3 || r.length <= 3) {
      if (n === r) return true;
    } else if (/\d/.test(r)) {
      if (n.startsWith(r) || n.endsWith(r)) return true;
    } else if (n.includes(r)) {
      return true;
    }
  }
  return false;
}

function hashidToId(value: number, alphabet: string): string {
  const chars = alphabet.split("");
  const out: string[] = [];
  let o = value;
  do {
    out.unshift(chars[o % chars.length]);
    o = Math.floor(o / chars.length);
  } while (o > 0);
  return out.join("");
}

function hashidEncodeNumbers(nums: number[]): string {
  for (let attempt = 0; ; attempt++) {
    let c = nums.length;
    nums.forEach((u, d) => {
      c =
        HASHID_ALPHABET.codePointAt(u % HASHID_ALPHABET.length)! + d + c;
    });
    let r = c % HASHID_ALPHABET.length;
    r = (r + attempt) % HASHID_ALPHABET.length;
    let s = HASHID_ALPHABET.slice(r) + HASHID_ALPHABET.slice(0, r);
    const lottery = s.charAt(0);
    s = s.split("").reverse().join("");
    const parts: string[] = [lottery];
    for (let idx = 0; idx < nums.length; idx++) {
      parts.push(hashidToId(nums[idx], s.slice(1)));
      if (idx < nums.length - 1) {
        parts.push(s.slice(0, 1));
        s = hashidShuffle(s);
      }
    }
    let a = parts.join("");
    if (HASHID_MIN_LENGTH > a.length) {
      a += s.slice(0, 1);
      while (HASHID_MIN_LENGTH - a.length > 0) {
        s = hashidShuffle(s);
        a += s.slice(
          0,
          Math.min(HASHID_MIN_LENGTH - a.length, s.length),
        );
      }
    }
    if (!hashidIsBlocked(a)) return a;
  }
}

export function encodeWatchId(id: number): string {
  return hashidEncodeNumbers([id]);
}

function hashidToNumber(text: string, alphabet: string): number {
  const chars = alphabet.split("");
  let v = 0;
  for (const ch of text) v = v * chars.length + chars.indexOf(ch);
  return v;
}

function hashidDecode(text: string): number[] {
  if (text === "") return [];
  const alphabet = HASHID_ALPHABET.split("");
  for (const ch of text.split("")) {
    if (!alphabet.includes(ch)) return [];
  }
  const lotteryIdx = HASHID_ALPHABET.indexOf(text.charAt(0));
  let i =
    HASHID_ALPHABET.slice(lotteryIdx) +
    HASHID_ALPHABET.slice(0, lotteryIdx);
  i = i.split("").reverse().join("");
  let rest = text.slice(1);
  const out: number[] = [];
  while (rest.length > 0) {
    const sep = i.slice(0, 1);
    const parts = rest.split(sep);
    if (parts[0] === "") return out;
    out.push(hashidToNumber(parts[0], i.slice(1)));
    if (parts.length > 1) i = hashidShuffle(i);
    rest = parts.slice(1).join(sep);
  }
  return out;
}

// Mirrors the site's NL(): only canonical encodings decode.
export function decodeWatchId(seg: string): number | null {
  const decoded = hashidDecode(seg);
  if (decoded.length !== 1) return null;
  if (hashidEncodeNumbers(decoded) !== seg) return null;
  return decoded[0];
}

// Default per-request timeout for backend JSON calls (ms).
export function getStreamTimeout(): number {
  return 20000;
}

// "a=1&b=2" query-string builder (URLSearchParams encodes spaces
// as +; backends accept either, but match the plain form).
export function parameterized(
  obj: Record<string, string | number | boolean>,
): string {
  return Object.entries(obj)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}
