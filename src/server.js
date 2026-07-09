/*!
 * @ai-native-solutions/fallgarden-mcp
 * MCP stdio server for FallGarden.
 * Session-scoped in-memory vault. 6 tools + 2 resources.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, ListResourcesRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { Vault, md } from '@ai-native-solutions/fallgarden-sdk';

export const TOOL_NAMES = ['put_note', 'get_note', 'render_note', 'search_notes', 'graph', 'backlinks'];

// Session-scoped vault (per stdio process).
const vault = new Vault();

const tools = [
  {
    name: 'put_note',
    description: 'Create or overwrite a note in the vault. Path is like "Ideas.md" or "Journal/2026-07-09.md".',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Note path, e.g. "Ideas.md".' },
        body: { type: 'string', description: 'Markdown body. Supports [[wikilinks]], #tags, tables, tasks, code blocks.' }
      },
      required: ['path', 'body']
    }
  },
  {
    name: 'get_note',
    description: 'Return the raw markdown body of a note by path.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path']
    }
  },
  {
    name: 'render_note',
    description: 'Render a note to HTML with wikilinks resolved (broken links get .broken class) and tags marked.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path']
    }
  },
  {
    name: 'search_notes',
    description: 'Full-text search across the vault. Returns ranked hits with snippets. Uses inverted-index scoring with 0.3x prefix bonus.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        limit: { type: 'number', default: 20 }
      },
      required: ['query']
    }
  },
  {
    name: 'graph',
    description: 'Return the note graph: nodes (notes and optionally tags) with degree, plus links.',
    inputSchema: {
      type: 'object',
      properties: {
        include_tags: { type: 'boolean', default: true }
      }
    }
  },
  {
    name: 'backlinks',
    description: 'Return notes that link to the given path via [[Wikilink]] with a surrounding snippet.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path']
    }
  }
];

const server = new Server(
  { name: 'fallgarden-mcp', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  try {
    if (name === 'put_note') {
      vault.put(args.path, args.body);
      return { content: [{ type: 'text', text: `wrote ${args.path} (${args.body.length} bytes) · vault size ${vault.files.size}` }] };
    }
    if (name === 'get_note') {
      const rec = vault.get(args.path);
      if (!rec) return { content: [{ type: 'text', text: `not found: ${args.path}` }], isError: true };
      return { content: [{ type: 'text', text: rec.body }] };
    }
    if (name === 'render_note') {
      const html = vault.render(args.path);
      if (!html) return { content: [{ type: 'text', text: `not found: ${args.path}` }], isError: true };
      return { content: [{ type: 'text', text: html }] };
    }
    if (name === 'search_notes') {
      const hits = vault.search(args.query, { limit: args.limit || 20 });
      return { content: [{ type: 'text', text: JSON.stringify(hits, null, 2) }] };
    }
    if (name === 'graph') {
      const g = vault.graph({ includeTags: args.include_tags !== false });
      return { content: [{ type: 'text', text: JSON.stringify(g, null, 2) }] };
    }
    if (name === 'backlinks') {
      const b = vault.backlinks(args.path);
      return { content: [{ type: 'text', text: JSON.stringify(b, null, 2) }] };
    }
    return { content: [{ type: 'text', text: `unknown tool: ${name}` }], isError: true };
  } catch (e) {
    return { content: [{ type: 'text', text: `error: ${e.message}` }], isError: true };
  }
});

// Resources: vault manifest + all tags
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    { uri: 'fallgarden://vault/manifest', name: 'Vault manifest', description: 'Paths of all notes in the vault', mimeType: 'application/json' },
    { uri: 'fallgarden://vault/tags', name: 'Vault tags', description: 'All tags used across the vault', mimeType: 'application/json' }
  ]
}));

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  const uri = req.params.uri;
  if (uri === 'fallgarden://vault/manifest') {
    const paths = [...vault.files.keys()];
    return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify({ count: paths.length, paths }, null, 2) }] };
  }
  if (uri === 'fallgarden://vault/tags') {
    return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(vault.allTags(), null, 2) }] };
  }
  throw new Error(`unknown resource: ${uri}`);
});

export async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('fallgarden-mcp · stdio · 6 tools · 2 resources · ready');
}
