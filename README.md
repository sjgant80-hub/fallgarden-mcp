# @ai-native-solutions/fallgarden-mcp

MCP stdio server for FallGarden. Exposes 6 tools + 2 resources over the Model Context Protocol so Claude Code (and any MCP client) can drive a sovereign second-brain vault: create notes, wikilinks, tags, graph, backlinks, search.

MIT.

## Install & wire into Claude Code

```bash
npm i -g @ai-native-solutions/fallgarden-mcp

# then, one time:
claude mcp add fallgarden -- fallgarden-mcp
```

Or, without a global install:

```bash
claude mcp add fallgarden -- npx -y @ai-native-solutions/fallgarden-mcp
```

Restart Claude Code. The tools appear as `mcp__fallgarden__put_note`, etc.

## Tools

| tool | args | returns |
|---|---|---|
| `put_note` | `path`, `body` | write confirmation |
| `get_note` | `path` | raw markdown |
| `render_note` | `path` | HTML with wikilinks + tags |
| `search_notes` | `query`, `limit?` | ranked hits with snippets |
| `graph` | `include_tags?` | `{ nodes, links }` |
| `backlinks` | `path` | notes linking here + snippets |

## Resources

- `fallgarden://vault/manifest` — all paths in the vault.
- `fallgarden://vault/tags` — all tags used.

## Session model

The vault is held in-memory per stdio process. It is fresh at every `claude mcp` startup — this is intentional (sovereign, ephemeral). Persist by calling `get_note` and saving the output yourself, or pair with `fallgarden-api` for a long-running vault.

## Verify

```bash
npm test           # module loads, tool names print
node bin/fallgarden-mcp.js   # start stdio; Ctrl-C to stop
```

## Companions

- `@ai-native-solutions/fallgarden-sdk` — the underlying library.
- `@ai-native-solutions/fallgarden-api` — HTTP wrapper.

## License

MIT · [AI-Native Solutions](https://ai-nativesolutions.com)
