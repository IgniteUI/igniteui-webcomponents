# Setting Up the Ignite UI CLI MCP Server

> **Part of the [`igniteui-wc-choose-components`](../SKILL.md) skill hub.**

With the Ignite UI CLI MCP server, AI assistants can find Ignite UI components, read component documentation, and support related Ignite UI workflows. You must configure the server in your editor before these tools become available.

<!-- mcp-setup igniteui-cli level=2 -->
`npx -y igniteui-cli ai-config` in the project root configures this server and the Ignite UI Theming server in one step. It keeps the entries that the configuration already has. A project that `npx igniteui-cli new` created has both servers. Use the steps below when `ai-config` does not support your editor.

## VS Code and Claude Code

Create or edit `.mcp.json` in the workspace root. VS Code, Claude Code and GitHub Copilot read this file. The older `.vscode/mcp.json` (with a `servers` key) is deprecated, so do not create it.

```json
{
  "mcpServers": {
    "igniteui-cli": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "igniteui-cli", "mcp"]
    }
  }
}
```

`npx -y` runs `igniteui-cli` from `node_modules` when the project has it. Otherwise it downloads the package from the npm registry.

To add the server to Claude Code outside the project file, run:

```bash
claude mcp add igniteui-cli -- npx -y igniteui-cli mcp
```

## Cursor

Create or edit `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "igniteui-cli": {
      "command": "npx",
      "args": ["-y", "igniteui-cli", "mcp"]
    }
  }
}
```

## Claude Desktop

Edit the configuration file of Claude Desktop:

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "igniteui-cli": {
      "command": "npx",
      "args": ["-y", "igniteui-cli", "mcp"]
    }
  }
}
```

## JetBrains IDEs

1. Open **Settings → Tools → AI Assistant → MCP Servers**.
2. Click **+ Add MCP Server**.
3. Set **Command** to `npx` and **Arguments** to `-y igniteui-cli mcp`.
4. Click **OK**, and restart the AI Assistant.

## Verifying the Setup

Ask your AI assistant: "List all available Ignite UI Web Components." When the server runs, the `list_components` tool returns the components for `framework: "webcomponents"`.
<!-- /mcp-setup -->
