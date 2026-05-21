import { z } from 'zod'
import { getAdminClient, resolvePropertyId } from '../auth.js'

export const schema = {
  property_id: z.string().optional().describe('GA4 property ID. Falls back to GA4_DEFAULT_PROPERTY_ID env var.'),
}

export const name = 'get_google_ads_links'
export const description =
  'Get linked Google Ads account(s) for a GA4 property. Returns Customer ID, account name, and personalization status. Use this to resolve which Google Ads account a Campaign ID belongs to.'

export async function handler(args: z.infer<z.ZodObject<typeof schema>>) {
  const client = getAdminClient()
  const property = resolvePropertyId(args.property_id)

  const response = await client.properties.googleAdsLinks.list({ parent: property })
  const links = response.data.googleAdsLinks ?? []

  if (!links.length) return { content: [{ type: 'text' as const, text: 'No Google Ads accounts linked to this GA4 property.' }] }

  const lines = links.map(link => {
    const customerId = link.customerId ?? 'unknown'
    const name = link.name ?? ''
    const personalization = link.adsPersonalizationEnabled ? 'Enabled' : 'Disabled'
    return `Customer ID: ${customerId}\nResource name: ${name}\nAds Personalization: ${personalization}`
  })

  return { content: [{ type: 'text' as const, text: lines.join('\n\n') }] }
}
