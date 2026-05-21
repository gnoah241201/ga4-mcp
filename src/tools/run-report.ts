import { z } from 'zod'
import { getDataClient, resolvePropertyId } from '../auth.js'

const DateRangeSchema = z.object({
  start_date: z.string().describe('YYYY-MM-DD or relative: "7daysAgo", "yesterday", "today"'),
  end_date: z.string().describe('YYYY-MM-DD or relative: "7daysAgo", "yesterday", "today"'),
})

export const schema = {
  property_id: z.string().optional().describe('GA4 property ID e.g. "123456789". Falls back to GA4_DEFAULT_PROPERTY_ID env var.'),
  date_ranges: z.array(DateRangeSchema).min(1).max(2).describe('1 range for standard report, 2 ranges for period comparison'),
  dimensions: z.array(z.string()).optional().describe('e.g. ["sessionGoogleAdsCampaignName", "country", "deviceCategory"]'),
  metrics: z.array(z.string()).min(1).describe('e.g. ["sessions", "activeUsers", "conversions", "totalRevenue"]'),
  limit: z.number().int().min(1).max(10000).optional().default(100).describe('Max rows to return'),
}

export const name = 'run_report'
export const description =
  'Run a custom GA4 report. Supports Google Ads dimensions (sessionGoogleAdsCampaignId, sessionGoogleAdsCampaignName, sessionGoogleAdsAdGroupName, sessionGoogleAdsKeyword, sessionGoogleAdsAdNetworkType, sessionGoogleAdsQuery). Use get_metadata to discover all available dimensions and metrics.'

export async function handler(args: z.infer<z.ZodObject<typeof schema>>) {
  const client = getDataClient()
  const property = resolvePropertyId(args.property_id)

  const response = await client.properties.runReport({
    property,
    requestBody: {
      dateRanges: args.date_ranges.map((r: { start_date: string; end_date: string }) => ({ startDate: r.start_date, endDate: r.end_date })),
      dimensions: args.dimensions?.map((n: string) => ({ name: n })),
      metrics: args.metrics.map((n: string) => ({ name: n })),
      limit: String(args.limit ?? 100),
    },
  })

  const report = response.data
  if (!report.rows?.length) return { content: [{ type: 'text' as const, text: 'No data returned for the given parameters.' }] }

  const dimHeaders = (report.dimensionHeaders ?? []).map((h: { name?: string | null }) => h.name ?? '')
  const metHeaders = (report.metricHeaders ?? []).map((h: { name?: string | null }) => h.name ?? '')
  const headers = [...dimHeaders, ...metHeaders]

  const rows = (report.rows ?? []).map((row: { dimensionValues?: Array<{ value?: string | null }>; metricValues?: Array<{ value?: string | null }> }) => {
    const dims = (row.dimensionValues ?? []).map((v: { value?: string | null }) => v.value ?? '')
    const mets = (row.metricValues ?? []).map((v: { value?: string | null }) => v.value ?? '')
    return [...dims, ...mets].join('\t')
  })

  const table = [headers.join('\t'), ...rows].join('\n')
  const summary = `Rows: ${report.rows.length}${report.rowCount ? ` of ${report.rowCount} total` : ''}`

  return { content: [{ type: 'text' as const, text: `${summary}\n\n${table}` }] }
}
