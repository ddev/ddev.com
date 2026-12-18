/**
 * Fetches live DDEV usage stats from Amplitude at build time.
 */

import dotenv from "dotenv"
import { getCache, putCache } from "./api"
import {
  getSampleChart,
  getSampleCommandUsage,
  getSampleMonthlyUserHistory,
  getSampleProjectProperty,
  getSamplePullUsage,
} from "./amplitude-sample-data"

dotenv.config()

// Saved chart IDs behind each usage-stats section (see https://app.amplitude.com/analytics/ddev/home)
export const AMPLITUDE_CHARTS = {
  environment: "vkdc4w6s",
  cmsProjectTypes: "jz0wqx1w",
  macosDockerProviders: "2orxojlh",
  wsl2DockerProviders: "5o615zus",
  linuxDockerProviders: "39z7c3sh",
  macosArchitecture: "mdfdgo7k",
  addOns: "3iqv1isv",
  // Only for its share link; the page's numbers come from getPullUsage().
  ddevPull: "3amvlqjp",
  versions: "p2qwr8n6",
  timezones: "s42r2mvx",
} as const

// Public, unauthenticated "Share" links for each saved chart above, so
// visitors can explore the live data themselves without an Amplitude login.
// There's no API to mint these; they're created via the Amplitude UI.
export const AMPLITUDE_SHARE_LINKS: Partial<
  Record<keyof typeof AMPLITUDE_CHARTS, string>
> = {
  environment:
    "https://app.amplitude.com/analytics/share/1238aca77448459aac7473f2fedbe109",
  cmsProjectTypes:
    "https://app.amplitude.com/analytics/share/0619ab47f9cd433cb14bdea4b4aab3e2",
  macosDockerProviders:
    "https://app.amplitude.com/analytics/share/07d652c6e14e44c68b192625ea8ee066",
  wsl2DockerProviders:
    "https://app.amplitude.com/analytics/share/dad41af1c2a44bb6af1d6ec8cad65bd7",
  // linuxDockerProviders:
  //   "https://app.amplitude.com/analytics/share/REPLACE_ME",
  macosArchitecture:
    "https://app.amplitude.com/analytics/share/5aedd7e813a642cab03306e179604836",
  addOns:
    "https://app.amplitude.com/analytics/share/4e4959f0f36c49d6a24cc2726e8231e5",
  ddevPull:
    "https://app.amplitude.com/analytics/share/4837a47cab1b46eb95c8a4b73f3a5bb2",
  versions:
    "https://app.amplitude.com/analytics/share/a0fde21314e34378831943af7f9dd022",
  timezones:
    "https://app.amplitude.com/analytics/share/5735804e9a83429cb6d131b62aa174a6",
}

export const amplitudeCredentialsSet: boolean = (() => {
  if (!process.env.AMPLITUDE_API_KEY || !process.env.AMPLITUDE_SECRET_KEY) {
    if (import.meta.env.PROD) {
      console.warn(
        "AMPLITUDE_API_KEY/AMPLITUDE_SECRET_KEY not set. You can ignore this warning for local development."
      )
    }
    return false
  }
  return true
})()

// Without credentials, fall back to sample data (see ./amplitude-sample-data),
// except on the real Cloudflare Pages deploy (CF_PAGES), which should show the
// "data isn't available" notice rather than fabricated numbers. Not PROD-gated:
// `astro build` sets PROD for the local build too, where we do want samples.
export const useSampleData = !amplitudeCredentialsSet && !process.env.CF_PAGES

const authHeader = () =>
  "Basic " +
  Buffer.from(
    `${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_SECRET_KEY}`
  ).toString("base64")

// Every build with Amplitude keys, such as Cloudflare Pages and the Test
// workflow, spends the same hourly query budget, so builds can get HTTP 429.
// Once retries run out, later requests in this build try only once.
const RETRY_DELAYS_SECONDS = [10, 30]
let amplitudeUnavailable = false

/**
 * GETs an Amplitude API URL and returns its parsed JSON, or null when
 * Amplitude is still rate-limited or down after retries, so the page leaves
 * that section out instead of failing the deploy. Other error statuses throw,
 * since they point at a broken query or bad credentials.
 */
async function amplitudeGet(url: string, what: string): Promise<any | null> {
  const delays = amplitudeUnavailable ? [] : RETRY_DELAYS_SECONDS
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { Authorization: authHeader() },
    })
    if (response.ok) {
      return response.json()
    }
    if (response.status !== 429 && response.status < 500) {
      throw new Error(
        `Amplitude ${what} request failed: HTTP ${response.status}`
      )
    }
    if (attempt >= delays.length) {
      amplitudeUnavailable = true
      console.warn(
        `Amplitude ${what} request failed: HTTP ${response.status}, leaving its section out`
      )
      return null
    }
    const retryAfter = Number(response.headers.get("Retry-After"))
    const seconds = retryAfter > 0 ? Math.min(retryAfter, 60) : delays[attempt]
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
  }
}

export type AmplitudeChartRow = {
  label: string
  values: number[]
}

export type AmplitudeChart = {
  title: string
  // "Totals" (safe to sum across columns) or "Uniques" (a user counted in
  // multiple columns would be double-counted by summing, so only the most
  // recent column should be treated as the current value).
  metric: string
  columns: string[]
  rows: AmplitudeChartRow[]
}

/**
 * Parses one CSV line into fields, honoring quoted fields with embedded
 * commas and escaped ("") quotes, and stripping Amplitude's leading tab
 * character from each field.
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        current += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ",") {
      fields.push(current)
      current = ""
    } else {
      current += char
    }
  }
  fields.push(current)

  return fields.map((field) => field.replace(/^\t/, ""))
}

/**
 * Amplitude's chart CSV export mixes a title, metric label, and filter
 * description above the actual data table, separated by blank lines. The
 * data table (header row + data rows) is always the last such block.
 */
function parseAmplitudeChartCsv(csvText: string): AmplitudeChart {
  const lines = csvText.split(/\r\n/)
  const titleRow = parseCsvLine(lines[0] ?? "")
  const title = titleRow[0] ?? ""

  const blocks: string[][][] = [[]]
  for (const line of lines.slice(1)) {
    if (line === "") {
      if (blocks[blocks.length - 1].length > 0) {
        blocks.push([])
      }
      continue
    }
    blocks[blocks.length - 1].push(parseCsvLine(line))
  }

  const nonEmptyBlocks = blocks.filter((block) => block.length > 0)
  const metric = nonEmptyBlocks[0]?.[0]?.[0] ?? ""
  const dataBlock = nonEmptyBlocks.pop() ?? []
  const [header, ...dataRows] = dataBlock

  return {
    title,
    metric,
    columns: (header ?? []).slice(1),
    rows: dataRows.map((row) => ({
      label: row[0] ?? "",
      values: row.slice(1).map((value) => parseFloat(value) || 0),
    })),
  }
}

export type PercentageRow = {
  label: string
  count: number
  percent: number
}

/**
 * Reduces a parsed chart's rows to a single {label, count, percent} per row,
 * for rendering as a simple bar list.
 *
 * "composition" charts (Amplitude's pie/donut charts) already export a
 * count column and a percent-of-total column per row, which are used as-is.
 *
 * "segmentation" charts (Amplitude's bar/line charts) export either one
 * value column (already the metric for the full range) or several
 * (one per day/week/month). For the additive "Totals" metric, those
 * columns are summed; for "Uniques" (or anything else), summing would
 * double-count users seen in multiple columns, so only the most recent
 * column is used as the current value.
 */
export function toPercentageRows(
  chart: AmplitudeChart,
  kind: "composition" | "segmentation",
  options: { exclude?: string[] } = {}
): PercentageRow[] {
  const exclude = new Set(options.exclude ?? [])

  if (kind === "composition") {
    const counts = chart.rows
      .filter((row) => !exclude.has(row.label))
      .map((row) => ({ label: row.label, count: row.values[0] ?? 0 }))
      .filter((row) => row.count > 0)
    const grandTotal = counts.reduce((sum, row) => sum + row.count, 0) || 1

    return counts
      .map((row) => ({ ...row, percent: (row.count / grandTotal) * 100 }))
      .sort((a, b) => b.count - a.count)
  }

  // For multi-column "Uniques" data, the most recent column is often a
  // still-accumulating partial period (e.g. "today", not yet over), so the
  // most recently *complete* column (second-to-last) is used instead.
  const uniquesColumnIndex =
    chart.columns.length > 1
      ? chart.columns.length - 2
      : chart.columns.length - 1

  const counts = chart.rows
    .filter((row) => !exclude.has(row.label))
    .map((row) => ({
      label: row.label,
      count:
        chart.metric === "Totals"
          ? row.values.reduce((sum, value) => sum + value, 0)
          : (row.values[uniquesColumnIndex] ?? 0),
    }))
    // A count of 0 in the selected column usually just means that row had
    // usage in an earlier or later (excluded, partial) column instead —
    // not that it's genuinely unused. Not worth showing either way.
    .filter((row) => row.count > 0)
  const grandTotal = counts.reduce((sum, row) => sum + row.count, 0) || 1

  return counts
    .map((row) => ({ ...row, percent: (row.count / grandTotal) * 100 }))
    .sort((a, b) => b.count - a.count)
}

// Amplitude reports timezones as abbreviations (CEST, EDT, …), which most
// readers can't place. This maps the common ones to a UTC offset shown in
// parentheses, e.g. "CEST (UTC+2)". A handful of abbreviations are genuinely
// ambiguous across regions; those resolve to the interpretation most likely
// among DDEV users (noted inline). Unknown abbreviations are left untouched.
const TIMEZONE_OFFSETS: Record<string, string> = {
  UTC: "UTC",
  GMT: "UTC+0",
  // Western/Central/Eastern Europe (standard + summer)
  WET: "UTC+0",
  WEST: "UTC+1",
  BST: "UTC+1", // British Summer Time
  IST_IE: "UTC+1", // (Irish Standard Time — not the default IST below)
  CET: "UTC+1",
  CEST: "UTC+2",
  EET: "UTC+2",
  EEST: "UTC+3",
  MSK: "UTC+3",
  // Americas
  EST: "UTC-5",
  EDT: "UTC-4",
  CST: "UTC-6", // US Central (ambiguous with China Standard Time, UTC+8)
  CDT: "UTC-5",
  MST: "UTC-7",
  MDT: "UTC-6",
  PST: "UTC-8",
  PDT: "UTC-7",
  AKST: "UTC-9",
  AKDT: "UTC-8",
  HST: "UTC-10",
  BRT: "UTC-3",
  ART: "UTC-3",
  // Asia / Oceania / Africa
  IST: "UTC+5:30", // India Standard Time (most likely for DDEV usage)
  PKT: "UTC+5",
  NPT: "UTC+5:45",
  BDT: "UTC+6",
  ICT: "UTC+7",
  WIB: "UTC+7",
  HKT: "UTC+8",
  SGT: "UTC+8",
  AWST: "UTC+8",
  PHT: "UTC+8",
  JST: "UTC+9",
  KST: "UTC+9",
  ACST: "UTC+9:30",
  AEST: "UTC+10",
  AEDT: "UTC+11",
  NZST: "UTC+12",
  NZDT: "UTC+13",
  GST: "UTC+4",
  WAT: "UTC+1",
  CAT: "UTC+2",
  SAST: "UTC+2",
  EAT: "UTC+3",
}

/**
 * Appends a UTC offset to timezone-abbreviation labels, e.g. "EDT" ->
 * "EDT (UTC-4)". Labels with no known mapping (and "UTC" itself) are left
 * unchanged.
 */
export function withTimezoneOffsets(rows: PercentageRow[]): PercentageRow[] {
  return rows.map((row) => {
    const offset = TIMEZONE_OFFSETS[row.label]
    return offset && offset !== row.label
      ? { ...row, label: `${row.label} (${offset})` }
      : row
  })
}

/**
 * Gets the parsed data for a saved Amplitude chart by chart ID.
 * Returns null when Amplitude credentials aren't configured.
 */
export async function getAmplitudeChart(
  chartId: string
): Promise<AmplitudeChart | null> {
  const cacheFilename = `amplitude-chart-${chartId}.json`
  const cachedData = getCache(cacheFilename)

  if (cachedData) {
    return cachedData
  }

  if (!amplitudeCredentialsSet) {
    return useSampleData
      ? getSampleChart(SAMPLE_CHART_KEY_BY_ID[chartId] ?? "")
      : null
  }

  const json = await amplitudeGet(
    `https://amplitude.com/api/3/chart/${chartId}/csv`,
    `chart ${chartId}`
  )
  if (!json) {
    return null
  }

  const chart = parseAmplitudeChartCsv(json.data)

  putCache(cacheFilename, JSON.stringify(chart))

  return chart
}

export type MonthlyUserHistory = {
  monthStartDates: string[]
  uniqueUsers: number[]
}

/**
 * Gets monthly unique-user counts for close to the longest range Amplitude's
 * data retention allows (roughly the trailing 12 months), via an ad hoc
 * Events Segmentation query rather than a saved chart, so the range isn't
 * capped by a chart's fixed date-range setting.
 *
 * Monthly (rather than weekly) buckets are used deliberately: a single
 * holiday week (e.g. Christmas/New Year) reads as an alarming cliff on a
 * weekly chart, but barely registers once averaged across a whole month.
 */
export async function getMonthlyUserHistory(): Promise<MonthlyUserHistory | null> {
  const cacheFilename = "amplitude-monthly-user-history.json"
  const cachedData = getCache(cacheFilename)

  if (cachedData) {
    return cachedData
  }

  if (!amplitudeCredentialsSet) {
    return useSampleData ? getSampleMonthlyUserHistory() : null
  }

  const end = new Date()
  // 11 months before the current month, so requesting through today gives
  // 12 buckets (11 complete months + the current partial one, dropped
  // below) while staying safely inside the ~12-month retention window.
  const start = new Date(end.getFullYear(), end.getMonth() - 11, 1)
  const toYyyymmdd = (date: Date) =>
    date.toISOString().slice(0, 10).replace(/-/g, "")

  const params = new URLSearchParams({
    e: JSON.stringify({ event_type: "Project" }),
    start: toYyyymmdd(start),
    end: toYyyymmdd(end),
    i: "30",
    m: "uniques",
  })

  const json = await amplitudeGet(
    `https://amplitude.com/api/2/events/segmentation?${params.toString()}`,
    "monthly users"
  )
  if (!json) {
    return null
  }

  const { data } = json
  // Drop the most recent month: with `end` set to today, its bucket is
  // still accumulating and would show as a misleading dip.
  const history: MonthlyUserHistory = {
    monthStartDates: data.xValues.slice(0, -1),
    uniqueUsers: data.series[0].slice(0, -1),
  }

  putCache(cacheFilename, JSON.stringify(history))

  return history
}

/**
 * Active-user count for display: the most recent complete month's unique-user
 * count from {@link getMonthlyUserHistory}, rounded down to a clean thousands
 * figure (paired with a "+" in the UI). Falls back to a static estimate when
 * Amplitude data isn't available.
 */
export async function getActiveUsers(fallback = 20000): Promise<number> {
  const monthlyUserHistory = await getMonthlyUserHistory()
  const latestMonthlyUsers = monthlyUserHistory?.uniqueUsers.at(-1)
  return latestMonthlyUsers
    ? Math.floor(latestMonthlyUsers / 1000) * 1000
    : fallback
}

export type PropertyBreakdown = {
  rows: PercentageRow[]
}

/**
 * Gets a breakdown of unique users by a property scoped to DDEV's "Project"
 * event (e.g. "PHP Version", "Database Type"), via an ad hoc Events
 * Segmentation query. These properties only exist on that one event type,
 * so they need an inline `group_by` in the event definition rather than the
 * top-level `g` param used above for `platform` (a property Amplitude
 * tracks globally on every event).
 */
async function getProjectPropertyBreakdown(
  propertyName: string,
  options: { exclude?: string[] } = {}
): Promise<PropertyBreakdown | null> {
  const cacheKey = propertyName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  const cacheFilename = `amplitude-project-property-${cacheKey}.json`
  const cachedData = getCache(cacheFilename)

  if (cachedData) {
    return cachedData
  }

  if (!amplitudeCredentialsSet) {
    return useSampleData ? getSampleProjectProperty(propertyName) : null
  }

  const end = new Date()
  const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000)
  const toYyyymmdd = (date: Date) =>
    date.toISOString().slice(0, 10).replace(/-/g, "")

  const params = new URLSearchParams({
    e: JSON.stringify({
      event_type: "Project",
      group_by: [{ type: "event", value: propertyName }],
    }),
    start: toYyyymmdd(start),
    end: toYyyymmdd(end),
    i: "1",
    m: "uniques",
  })

  const json = await amplitudeGet(
    `https://amplitude.com/api/2/events/segmentation?${params.toString()}`,
    `"${propertyName}" breakdown`
  )
  if (!json) {
    return null
  }

  const { data } = json
  const exclude = new Set(options.exclude ?? [])
  // Inline group_by returns seriesLabels as [groupIndex, label] pairs,
  // unlike the plain string labels the top-level `g` param returns above.
  const counts = data.seriesLabels
    .map((entry: string | [number, string], index: number) => ({
      label: Array.isArray(entry) ? entry[1] : entry,
      count: data.seriesCollapsed[index]?.[0]?.value ?? 0,
    }))
    .filter(
      (row: { label: string; count: number }) =>
        !exclude.has(row.label) && row.count > 0
    )
  const grandTotal = counts.reduce(
    (sum: number, row: { count: number }) => sum + row.count,
    0
  )

  const breakdown: PropertyBreakdown = {
    rows: counts
      .map((row: { label: string; count: number }) => ({
        ...row,
        percent: grandTotal ? (row.count / grandTotal) * 100 : 0,
      }))
      .sort((a: PercentageRow, b: PercentageRow) => b.count - a.count),
  }

  putCache(cacheFilename, JSON.stringify(breakdown))

  return breakdown
}

// Built-in ddev commands documented at
// https://docs.ddev.com/en/stable/users/usage/commands/. The command-usage
// breakdown filters Amplitude's raw "Command Name" values to this set so it
// shows only real ddev subcommands. Everything else Amplitude records under
// that property is deliberately dropped: the "custom-command" aggregate and
// project-specific custom command names, second-level sub-args tracked as
// their own name (e.g. "pantheon"/"acquia" from `ddev pull pantheon`), and
// undocumented/legacy names. Keep sorted for easy scanning.
export const DDEV_COMMANDS: readonly string[] = [
  "add-on",
  "aliases",
  "artisan",
  "asterios",
  "auth",
  "blackfire",
  "cake",
  "clean",
  "composer",
  "config",
  "console",
  "craft",
  "dbeaver",
  "delete",
  "describe",
  "dotenv",
  "dr",
  "drush",
  "exec",
  "export-db",
  "heidisql",
  "help",
  "hostname",
  "import-db",
  "import-files",
  "launch",
  "list",
  "logs",
  "magento",
  "mailpit",
  "mariadb",
  "mutagen",
  "mysql",
  "npm",
  "npx",
  "php",
  "poweroff",
  "psql",
  "pull",
  "push",
  "querious",
  "restart",
  "sake",
  "self-upgrade",
  "sequelace",
  "share",
  "snapshot",
  "spark",
  "ssh",
  "start",
  "stop",
  "tableplus",
  "tui",
  "typo3",
  "utility",
  "version",
  "wp",
  "xdebug",
  "xhgui",
  "xhprof",
  "yarn",
]

// The bundled `ddev pull` providers counted by getPullUsage().
const PULL_PROVIDER_PATHS = [
  "ddev pull acquia",
  "ddev pull lagoon",
  "ddev pull pantheon",
  "ddev pull platform",
  "ddev pull upsun",
]

/**
 * The `weeks` most recent finished Sunday-to-Saturday weeks, as YYYYMMDD
 * strings. A week counts as finished 7 days after it ends. DDEV v1.25.6+
 * sends a week's `Command Summary` events (timestamped on that week's
 * Thursday) on each device's first run of a later week, so they only start
 * arriving on the Monday after the week, and need several days after that.
 */
function finishedWeeksRange(weeks: number): { start: string; end: string } {
  const dayMs = 24 * 60 * 60 * 1000
  const cutoff = new Date(Date.now() - 7 * dayMs)
  const end = new Date(
    cutoff.getTime() - ((cutoff.getUTCDay() + 1) % 7) * dayMs
  )
  const start = new Date(end.getTime() - (7 * weeks - 1) * dayMs)
  const toYyyymmdd = (date: Date) =>
    date.toISOString().slice(0, 10).replace(/-/g, "")
  return { start: toYyyymmdd(start), end: toYyyymmdd(end) }
}

// Runs an Events Segmentation query with an inline group_by and returns each
// group's value over the whole range.
async function getSegmentationGroups(
  params: Record<string, string>,
  what: string
): Promise<Map<string, number> | null> {
  const json = await amplitudeGet(
    `https://amplitude.com/api/2/events/segmentation?${new URLSearchParams(params).toString()}`,
    what
  )
  if (!json) {
    return null
  }

  const { data } = json
  const groups = new Map<string, number>()
  // Inline group_by returns seriesLabels as [groupIndex, label] pairs.
  data.seriesLabels.forEach(
    (entry: string | [number, string], index: number) => {
      const label = Array.isArray(entry) ? entry[1] : entry
      groups.set(label, data.seriesCollapsed[index]?.[0]?.value ?? 0)
    }
  )
  return groups
}

/**
 * Counts ddev command runs grouped by an event property ("Command Name" or
 * "Command Path") over finished weeks. DDEV v1.25.4 and older send one
 * `Command` event per run; v1.25.6+ sends one weekly `Command Summary` per
 * command, with the number of runs in `Count`. A release sends only one of
 * the two, so adding them doesn't double-count.
 */
async function getCommandRuns(
  property: string,
  options: { weeks: number; allowed: Set<string>; filters?: object[] }
): Promise<PropertyBreakdown | null> {
  const { start, end } = finishedWeeksRange(options.weeks)
  const filters = options.filters ?? []
  const range = { start, end, i: "1", limit: "1000" }

  const runs = await getSegmentationGroups(
    {
      ...range,
      e: JSON.stringify({
        event_type: "Command",
        filters,
        group_by: [{ type: "event", value: property }],
      }),
      m: "totals",
    },
    `"${property}" runs`
  )
  if (!runs) {
    return null
  }
  // With m=sums, the first group_by is the summed property and the second
  // is the grouping.
  const summaryRuns = await getSegmentationGroups(
    {
      ...range,
      e: JSON.stringify({
        event_type: "Command Summary",
        filters,
        group_by: [
          { type: "event", value: "Count" },
          { type: "event", value: property },
        ],
      }),
      m: "sums",
    },
    `"${property}" summaries`
  )
  if (!summaryRuns) {
    return null
  }
  for (const [label, count] of summaryRuns) {
    runs.set(label, (runs.get(label) ?? 0) + count)
  }

  const counts = [...runs]
    .map(([label, count]) => ({ label, count }))
    .filter((row) => options.allowed.has(row.label) && row.count > 0)
  const grandTotal = counts.reduce((sum, row) => sum + row.count, 0)

  return {
    rows: counts
      .map((row) => ({
        ...row,
        percent: grandTotal ? (row.count / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count),
  }
}

/**
 * Gets runs per ddev command in the most recent finished week, filtered to
 * DDEV_COMMANDS. Done in code (rather than an Amplitude saved chart's
 * allow-list) so the filter is version-controlled and reviewable.
 * Percentages are relative to the displayed (documented) commands only.
 */
export async function getCommandUsage(): Promise<PropertyBreakdown | null> {
  const cacheFilename = "amplitude-command-usage.json"
  const cachedData = getCache(cacheFilename)

  if (cachedData) {
    return cachedData
  }

  if (!amplitudeCredentialsSet) {
    return useSampleData ? getSampleCommandUsage() : null
  }

  const breakdown = await getCommandRuns("Command Name", {
    weeks: 1,
    allowed: new Set(DDEV_COMMANDS),
  })
  if (!breakdown) {
    return null
  }

  putCache(cacheFilename, JSON.stringify(breakdown))

  return breakdown
}

/**
 * Gets `ddev pull` runs per bundled hosting provider over the 13 most recent
 * finished weeks (about 3 months, since pulls are infrequent).
 */
export async function getPullUsage(): Promise<PropertyBreakdown | null> {
  const cacheFilename = "amplitude-pull-usage.json"
  const cachedData = getCache(cacheFilename)

  if (cachedData) {
    return cachedData
  }

  if (!amplitudeCredentialsSet) {
    return useSampleData ? getSamplePullUsage() : null
  }

  const breakdown = await getCommandRuns("Command Path", {
    weeks: 13,
    allowed: new Set(PULL_PROVIDER_PATHS),
    filters: [
      {
        subprop_type: "event",
        subprop_key: "Command Path",
        subprop_op: "is",
        subprop_value: PULL_PROVIDER_PATHS,
      },
    ],
  })
  if (!breakdown) {
    return null
  }

  putCache(cacheFilename, JSON.stringify(breakdown))

  return breakdown
}

export function getPhpVersions(): Promise<PropertyBreakdown | null> {
  return getProjectPropertyBreakdown("PHP Version", { exclude: ["(none)"] })
}

export function getDatabaseTypes(): Promise<PropertyBreakdown | null> {
  return getProjectPropertyBreakdown("Database Type", {
    exclude: ["(none)"],
  })
}

// Maps each saved chart's ID back to its AMPLITUDE_CHARTS key, so the
// chartId-based getAmplitudeChart() can look up sample data (keyed by name).
const SAMPLE_CHART_KEY_BY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(AMPLITUDE_CHARTS).map(([key, id]) => [id, key])
)
