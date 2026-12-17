---
license: MIT
name: skill-authoring
description: "Writes or changes a document that agents read in this repository: a skill in .agents/skills/ or skills/, AGENTS.md or .github/copilot-instructions.md. WHEN TO USE: creating or editing a skill, its description or its reference files, or an agent instruction file. WHEN NOT TO USE: changing a coding rule (edit .github/CODING_GUIDELINES.md, then its summary in .github/copilot-instructions.md with this skill)."
user-invocable: true
metadata:
  internal: true
---

# Skill Authoring

Rules for a document that an agent reads: a skill, `AGENTS.md` or
`.github/copilot-instructions.md`. A good document makes the agent take the same path through
it on each run.

## Two Kinds of Skill

|                    | Contributor skill                                                                                     | End-user skill                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Location           | `.agents/skills/<name>/SKILL.md`                                                                      | `skills/<name>/SKILL.md`                                                                             |
| `name`             | Plain kebab-case                                                                                      | `igniteui-wc-` and kebab-case                                                                        |
| Reader             | An agent that works in this repository                                                                | An agent that works in an application that uses the package                                          |
| Links              | The guidelines, the source and the other contributor skills                                           | Only files in `skills/`: the application has no other file of this repository                         |
| How the agent finds it | Codex reads the directory. Copilot and Claude Code read it through the `.github/skills` and `.claude/skills` symbolic links | The `skills` CLI or a copy from the package puts it in the skill directory of the agent. `llms.txt` lists it |

`npm run build` copies `skills/` into the package, so the copy in the package ships with the
next release. `npx skills add IgniteUI/igniteui-webcomponents` installs from the repository,
so a merged change reaches those users at once. An end-user skill names only the components
and APIs of a released version.

## Frontmatter

| Field                       | Rules                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `license`                   | Required. `MIT`.                                                                                                                                                                                |
| `name`                      | Required. The directory name. At most 64 characters: lowercase letters, numbers and hyphens. No reserved words (`anthropic`, `claude`).                                                       |
| `description`               | Required. At most 1,024 characters. No XML tags. See [The Description](#the-description).                                                                                                      |
| `metadata.internal`         | Required for a contributor skill, absent from an end-user skill. The YAML boolean `true`, not the string `"true"`. The [`skills` CLI](https://github.com/vercel-labs/skills) then hides the skill. |
| `user-invocable`            | Optional. `false` removes the slash command.                                                                                                                                                    |
| `disable-model-invocation`  | Optional. `true` makes the skill load only from its slash command: the agent does not load it from its description.                                                                   |

## The Description

The agent sees only `name` and `description` until it loads the skill, so the description
decides when the skill fires. Write three parts:

1. **A summary sentence** in the third person: what the skill makes or changes. For an
   end-user skill, `scripts/build-llms.mjs` copies the text before `WHEN TO USE:` into
   `llms.txt`.
2. **`WHEN TO USE:`** one trigger for each distinct case. Merge the synonyms of one case into
   one trigger. Put first the word that users write in their prompts ("theme", "grid",
   "Figma").
3. **`WHEN NOT TO USE:`** only the nearby cases whose triggers overlap with this skill, each
   with the full name of the skill to use instead.

Leave out what the body says: the steps, the outputs and the tools. For a contributor skill,
the row in the Skills table of `.github/copilot-instructions.md` is a second pointer. Give it
the same trigger as `WHEN TO USE:`.

## The Body

- **Steps, then reference.** A step is an action in order. Reference is a rule or a fact that
  the agent looks up. Put the steps where the agent sees them first.
- **A completion criterion for each step.** The agent must be able to check it: a command that
  passes, a table with a row for each component, a screenshot with no difference that the
  user did not accept. "Understand the design" is not a criterion.
- **Disclose by branch.** Keep in `SKILL.md` what every run needs. Move what only some runs
  need into `references/<topic>.md`, one level deep, and link it from the step that needs it,
  with its condition: "Read references/vue.md when `package.json` lists `vue`."
- **One place for each rule.** A contributor skill links to the section of the guidelines and
  gives the order, the commands and the code. An end-user skill states a shared rule in one
  skill, and the other skills link to it. A rule that is in three sections, or in capital
  letters, looks more important than the rules around it, and the copies drift apart.
- **The positive form.** Write the target: "Register only the components that the app uses."
  Use a prohibition only as a guardrail that has no positive form, and give the target with
  it.
- **Delete what the agent does without it:** an "Example Usage" or "When to Use" section that
  repeats the description, a "Related Skills" list that repeats `WHEN NOT TO USE`, a persona,
  a summary of the sections above it, and general advice such as "enable gzip".
- **The words of the code.** Use the terms that the guidelines and the code use (`spec.md`,
  region, element window, design token), and the same term for the same thing in each file.
- **MCP tools by their base name** (`get_doc`, not `mcp_igniteui-cli_get_doc`). Check each tool
  name and parameter against the server. For the theming server, run
  `node node_modules/igniteui-theming/dist/mcp/index.js` and send `tools/list` over stdio.
- **MCP server setup from its source.** The setup of the Ignite UI CLI and Theming servers
  lives in `scripts/templates/mcp/<server>.md`. A skill holds a copy between
  `<!-- mcp-setup <server> level=<n> -->` and `<!-- /mcp-setup -->`. Edit the source, then run
  `npm run mcp-setup:update`. `npm run check` fails when a copy differs.
- **Under 500 lines** for `SKILL.md`.

Write as the other documents of the repository do: short sentences, one instruction in each
sentence, active voice, present tense.

## Checklist

The skill is done when each item holds:

1. The frontmatter passes the [Frontmatter](#frontmatter) rules.
2. The description has a summary sentence, `WHEN TO USE:` and `WHEN NOT TO USE:`, and gives
   each other skill its full name.
3. Each step ends with a criterion that the agent can check.
4. Each rule is in one place, and each relative link resolves. This command prints the links
   that do not resolve:

   ```bash
   for f in $(find skills .agents/skills -name '*.md'); do
     grep -oE '\]\([^)#]+' "$f" | cut -c3- | grep -v '^http' | while read -r l; do
       [ -e "$(dirname "$f")/$l" ] || echo "$f: $l"
     done
   done
   ```

5. The skill is in its lists:
   - A contributor skill: the table in [`.agents/skills/README.md`](../README.md) and the
     Skills table in [`.github/copilot-instructions.md`](../../../.github/copilot-instructions.md).
   - An end-user skill: the table in [`skills/README.md`](../../../skills/README.md) and the
     "AI agent skills" list in [`README.md`](../../../README.md).
