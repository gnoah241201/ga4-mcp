import 'dotenv/config'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'

import * as runReport from './tools/run-report.js'
import * as runRealtime from './tools/run-realtime.js'
import * as runFunnel from './tools/run-funnel.js'
import * as getMetadata from './tools/get-metadata.js'
import * as getGoogleAdsLinks from './tools/get-google-ads-links.js'

const server = new McpServer({
  name: 'google-analytics',
  version: '1.0.0',
})

const tools = [runReport, runRealtime, runFunnel, getMetadata, getGoogleAdsLinks]

for (const tool of tools) {
  server.tool(
    tool.name,
    tool.description,
    tool.schema,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (args: any) => tool.handler(args),
  )
}

const transport = new StdioServerTransport()
await server.connect(transport)
