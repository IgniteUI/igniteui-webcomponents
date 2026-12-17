# Agent Skills for Ignite UI Web Components

These skills help GitHub Copilot, Claude Code, Codex and other AI agents use Ignite UI Web
Components in an application. A skill is a `SKILL.md` file, with reference files next to it,
that the agent loads when your request matches its description.

## Available Skills

| Skill                                                                                            | Use when                                                     |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| [igniteui-wc-choose-components](./igniteui-wc-choose-components/SKILL.md)                         | Deciding which components and packages to use                |
| [igniteui-wc-integrate-with-framework](./igniteui-wc-integrate-with-framework/SKILL.md)           | Adding the components to a React, Angular, Vue or vanilla JS app |
| [igniteui-wc-customize-component-theme](./igniteui-wc-customize-component-theme/SKILL.md)         | Applying a theme, brand colors or component styles           |
| [igniteui-wc-generate-from-image-design](./igniteui-wc-generate-from-image-design/SKILL.md)       | Building a view from a screenshot or mockup                  |
| [igniteui-wc-figma-to-app](./igniteui-wc-figma-to-app/SKILL.md)                                   | Building a view from a Figma file                            |
| [igniteui-wc-grids](./igniteui-wc-grids/SKILL.md)                                                 | Adding a data grid, or fixing one                            |
| [igniteui-wc-optimize-bundle-size](./igniteui-wc-optimize-bundle-size/SKILL.md)                   | Making the bundle smaller                                    |
| [igniteui-wc-migrate-grid-lite-to-premium](./igniteui-wc-migrate-grid-lite-to-premium/SKILL.md)   | Moving from Grid Lite to the premium Data Grid               |

## Installation

See [AI agent skills](../README.md#ai-agent-skills) in the README: the `skills` CLI, or a copy
of this directory from the package. To copy the skills by hand, put them in the project skill
directory of your agent:

| Agent          | Directory         |
| -------------- | ----------------- |
| GitHub Copilot | `.github/skills/` |
| Claude Code    | `.claude/skills/` |
| Codex          | `.agents/skills/` |

## How to Use

Ask in plain language. The agent loads the skill whose description matches the request:

- "How do I add igniteui-webcomponents to my React app?"
- "Change the button colors to match my brand."
- "Build this screenshot with Ignite UI Web Components."
- "Implement this Figma frame with Ignite UI Web Components."
- "My bundle is too large. How can I make it smaller?"

You can also name a skill: "Follow the igniteui-wc-integrate-with-framework skill for my
Angular app."

Several skills use the Ignite UI CLI and Ignite UI Theming MCP servers. To configure both in
one step, run `npx igniteui-cli ai-config` in your project.

## Contributing

To report a gap or propose an improvement,
[open an issue](https://github.com/IgniteUI/igniteui-webcomponents/issues) or a pull request.

## License

These skills use the same license as Ignite UI Web Components. See [LICENSE](../LICENSE).
