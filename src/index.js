#!/usr/bin/env node
// fallgarden-mcp · MCP stdio server wrapping fallgarden-sdk · MIT · AI-Native Solutions
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const server = new Server({ name: 'fallgarden-mcp', version: '1.0.0' }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'fallgarden_open_i_d_b',
    description: 'openIDB · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { openIDB } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof openIDB === 'function' ? await openIDB(args) : { error: 'openIDB not callable' };
    }
  },
  {
    name: 'fallgarden_idb_all',
    description: 'idbAll · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { idbAll } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof idbAll === 'function' ? await idbAll(args) : { error: 'idbAll not callable' };
    }
  },
  {
    name: 'fallgarden_idb_put',
    description: 'idbPut · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { idbPut } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof idbPut === 'function' ? await idbPut(args) : { error: 'idbPut not callable' };
    }
  },
  {
    name: 'fallgarden_idb_del',
    description: 'idbDel · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { idbDel } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof idbDel === 'function' ? await idbDel(args) : { error: 'idbDel not callable' };
    }
  },
  {
    name: 'fallgarden_open_vault',
    description: 'openVault · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { openVault } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof openVault === 'function' ? await openVault(args) : { error: 'openVault not callable' };
    }
  },
  {
    name: 'fallgarden_open_i_d_b_vault',
    description: 'openIDBVault · from fallgarden-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { openIDBVault } = await import('@ai-native-solutions/fallgarden-sdk');
      return typeof openIDBVault === 'function' ? await openIDBVault(args) : { error: 'openIDBVault not callable' };
    }
  }
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS.map(({ handler, ...rest }) => rest)
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const t = TOOLS.find(x => x.name === req.params.name);
  if (!t) throw new Error('unknown tool: ' + req.params.name);
  const result = await t.handler(req.params.arguments || {});
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

await server.connect(new StdioServerTransport());
console.error('fallgarden-mcp v1.0.0 · stdio ready');
