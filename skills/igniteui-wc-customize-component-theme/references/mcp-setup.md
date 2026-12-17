# Setting Up the Ignite UI Theming MCP Server

> **Part of the [`igniteui-wc-customize-component-theme`](../SKILL.md) skill.**

With the Ignite UI Theming MCP server, AI assistants can generate production-ready theming code. You must configure the server in your editor before the theming tools become available.

<!-- mcp-setup igniteui-theming level=2 -->
`npx -y igniteui-cli ai-config` in the project root configures this server and the Ignite UI CLI server in one step. It keeps the entries that the configuration already has. A project that `npx igniteui-cli new` created has both servers. Use the steps below when `ai-config` does not support your editor.

## VS Code and Claude Code

Create or edit `.mcp.json` in the workspace root. VS Code, Claude Code and GitHub Copilot read this file. The older `.vscode/mcp.json` (with a `servers` key) is deprecated, so do not create it.

```json
{
  "mcpServers": {
    "igniteui-theming": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "igniteui-theming", "igniteui-theming-mcp"]
    }
  }
}
```

`npx -y` runs `igniteui-theming` from `node_modules` when the project has it. Otherwise it downloads the package from the npm registry.

To add the server to Claude Code outside the project file, run:

```bash
claude mcp add igniteui-theming -- npx -y igniteui-theming igniteui-theming-mcp
```

## Cursor

Create or edit `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "igniteui-theming": {
      "command": "npx",
      "args": ["-y", "igniteui-theming", "igniteui-theming-mcp"]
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
    "igniteui-theming": {
      "command": "npx",
      "args": ["-y", "igniteui-theming", "igniteui-theming-mcp"]
    }
  }
}
```

## JetBrains IDEs

1. Open **Settings → Tools → AI Assistant → MCP Servers**.
2. Click **+ Add MCP Server**.
3. Set **Command** to `npx` and **Arguments** to `-y igniteui-theming igniteui-theming-mcp`.
4. Click **OK**, and restart the AI Assistant.

## Verifying the Setup

Ask your AI assistant: "Detect which Ignite UI platform my project uses." When the server runs, it reads `package.json` and returns the platform, for example `webcomponents`.
<!-- /mcp-setup -->
