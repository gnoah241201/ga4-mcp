import { z } from 'zod'
import { getDataClient, resolvePropertyId } from '../auth.js'

export const schema = {
  property_id: z.string().optional().describe('GA4 property ID. Falls back to GA4_DEFAULT_PROPERTY_ID env var.'),
  dimensions: z.array(z.string()).optional().describe('e.g. ["country", "deviceCategory", "unifiedScreenName"]'),
  metrics: z.array(z.string()).min(1).describe('e.g. ["activeUsers", "eventCount"]. Note: realtime metrics differ from standard report metrics.'),
  limit: z.number().int().min(1).max(10000).optional().default(50),
}

export const name = 'run_realtime_report'
export const description =
  'Get real-time GA4 data (last 30 minutes). Shows active users and live events. Note: no date_ranges — data is always the current moment.'

export async function handler(args: z.infer<z.ZodObject<typeof schema>>) {
  const client = getDataClient()
  const property = resolvePropertyId(args.property_id)

  const response = await client.properties.runRealtimeReport({
    property,
    requestBody: {
      dimensions: args.dimensions?.map((n: string) => ({ name: n })),
      metrics: args.metrics.map((n: string) => ({ name: n })),
      limit: String(args.limit ?? 50),
    },
  })

  const report = response.data
  if (!report.rows?.length) return { content: [{ type: 'text' as const, text: 'No active users right now.' }] }

  const dimHeaders = (report.dimensionHeaders ?? []).map((h: { name?: string | null }) => h.name ?? '')
  const metHeaders = (report.metricHeaders ?? []).map((h: { name?: string | null }) => h.name ?? '')
  const headers = [...dimHeaders, ...metHeaders]

  const rows = (report.rows ?? []).map((row: { dimensionValues?: Array<{ value?: string | null }>; metricValues?: Array<{ value?: string | null }> }) => {
    const dims = (row.dimensionValues ?? []).map((v: { value?: string | null }) => v.value ?? '')
    const mets = (row.metricValues ?? []).map((v: { value?: string | null }) => v.value ?? '')
    return [...dims, ...mets].join('\t')
  })

  const table = [headers.join('\t'), ...rows].join('\n')
  return { content: [{ type: 'text' as const, text: table }] }
}
