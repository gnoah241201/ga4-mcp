import { z } from 'zod'
import { getDataClient, resolvePropertyId } from '../auth.js'

export const schema = {
  property_id: z.string().optional().describe('GA4 property ID. Falls back to GA4_DEFAULT_PROPERTY_ID env var.'),
}

export const name = 'get_metadata'
export const description =
  'List all available dimensions and metrics for a GA4 property, including custom dimensions. Google Ads dimensions are highlighted. Use this to discover valid field names before calling run_report.'

export async function handler(args: z.infer<z.ZodObject<typeof schema>>) {
  const client = getDataClient()
  const property = resolvePropertyId(args.property_id)

  const response = await client.properties.getMetadata({ name: `${property}/metadata` })
  const { dimensions = [], metrics = [] } = response.data

  const googleAdsDims = dimensions.filter(d => d.apiName?.startsWith('sessionGoogleAds'))
  const customDims = dimensions.filter(d => d.customDefinition)
  const standardDims = dimensions.filter(d => !d.apiName?.startsWith('sessionGoogleAds') && !d.customDefinition)

  const customMets = metrics.filter(m => m.customDefinition)
  const standardMets = metrics.filter(m => !m.customDefinition)

  const fmt = (items: typeof dimensions) =>
    items.map(d => `  ${d.apiName} — ${d.uiName}`).join('\n')

  const lines = [
    `=== Google Ads Dimensions (${googleAdsDims.length}) ===`,
    fmt(googleAdsDims),
    '',
    `=== Custom Dimensions (${customDims.length}) ===`,
    customDims.length ? fmt(customDims) : '  (none)',
    '',
    `=== Standard Dimensions (${standardDims.length}) ===`,
    fmt(standardDims),
    '',
    `=== Custom Metrics (${customMets.length}) ===`,
    customMets.length ? fmt(customMets) : '  (none)',
    '',
    `=== Standard Metrics (${standardMets.length}) ===`,
    fmt(standardMets),
  ]

  return { content: [{ type: 'text' as const, text: lines.join('\n') }] }
}
