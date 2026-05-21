import { z } from 'zod'
import { getDataClient, resolvePropertyId } from '../auth.js'

const FunnelStepSchema = z.object({
  name: z.string().describe('Step label e.g. "Session start"'),
  event_name: z.string().describe('GA4 event name e.g. "session_start", "add_to_cart", "purchase"'),
})

const DateRangeSchema = z.object({
  start_date: z.string(),
  end_date: z.string(),
})

export const schema = {
  property_id: z.string().optional().describe('GA4 property ID. Falls back to GA4_DEFAULT_PROPERTY_ID env var.'),
  date_ranges: z.array(DateRangeSchema).min(1).max(1).describe('Single date range for funnel analysis'),
  funnel_steps: z.array(FunnelStepSchema).min(2).max(5).describe('2–5 funnel steps in order. Each step matches a GA4 event name.'),
  breakdown_dimension: z.string().optional().describe('Optional dimension to break down results by e.g. "deviceCategory", "sessionGoogleAdsCampaignName"'),
}

export const name = 'run_funnel_report'
export const description =
  'Run a funnel analysis across up to 5 steps using GA4 event names. Shows user count and drop-off at each step. Optionally break down by a dimension like campaign or device.'

export async function handler(args: z.infer<z.ZodObject<typeof schema>>) {
  const client = getDataClient()
  const property = resolvePropertyId(args.property_id)

  const funnelSteps = args.funnel_steps.map(step => ({
    name: step.name,
    filterExpression: {
      funnelEventFilter: {
        eventName: step.event_name,
      },
    },
  }))

  // runFunnelReport is in v1beta runtime but may be missing from type stubs
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = client.properties as any
  const response = await props.runFunnelReport({
    property,
    requestBody: {
      dateRanges: args.date_ranges.map((r: { start_date: string; end_date: string }) => ({ startDate: r.start_date, endDate: r.end_date })),
      funnel: { steps: funnelSteps },
      funnelBreakdown: args.breakdown_dimension
        ? { breakdownDimension: { name: args.breakdown_dimension } }
        : undefined,
    },
  })

  const report = response.data?.funnelTable
  if (!report?.rows?.length) return { content: [{ type: 'text' as const, text: 'No funnel data returned.' }] }

  const dimHeaders = (report.dimensionHeaders ?? []).map((h: { name?: string }) => h.name ?? '')
  const metHeaders = (report.metricHeaders ?? []).map((h: { name?: string }) => h.name ?? '')
  const headers = [...dimHeaders, ...metHeaders]

  const rows = (report.rows ?? []).map((row: { dimensionValues?: Array<{ value?: string }>; metricValues?: Array<{ value?: string }> }) => {
    const dims = (row.dimensionValues ?? []).map((v: { value?: string }) => v.value ?? '')
    const mets = (row.metricValues ?? []).map((v: { value?: string }) => v.value ?? '')
    return [...dims, ...mets].join('\t')
  })

  const table = [headers.join('\t'), ...rows].join('\n')
  return { content: [{ type: 'text' as const, text: table }] }
}
