# Contributor Skills

Step-by-step workflows for contributors to this repository. The end-user skills that ship with
the package are in [`skills/`](../../skills/).

- The rules are in the [Coding Guidelines](../../.github/CODING_GUIDELINES.md). A skill gives
  the order in which to apply them. When a skill and the guidelines disagree, the guidelines
  win and the skill needs a fix.
- The behavior of a component is in its `src/components/[name]/spec.md`. Read it before you
  change the component, and update it in the same change.

## Available Skills

| Skill                                                 | Use when                                   |
| ----------------------------------------------------- | ------------------------------------------ |
| [create-new-component](./create-new-component/)       | Scaffolding a new component                |
| [add-component-property](./add-component-property/)   | Adding a reactive property to a component  |
| [update-component-styles](./update-component-styles/) | Changing the SCSS or themes of a component |
| [review-component-pr](./review-component-pr/)         | Reviewing a component pull request         |
| [skill-authoring](./skill-authoring/)                 | Writing or updating a skill                |

## How an Agent Finds a Skill

- **Codex** reads `.agents/skills/`.
- **Copilot** reads `.github/skills/`, which is a symbolic link to this directory. In a clone
  without symbolic links (Git for Windows with `core.symlinks=false`), `.github/skills` is a
  plain file, and Copilot uses the Skills table of `copilot-instructions.md`, as Claude Code
  does.
- **Claude Code** reads neither directory. It loads
  [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) through the
  import in `AGENTS.md`, and the Skills table of that file sends it to the skill of the task.

You can also name a skill in your prompt: "Follow the create-new-component skill to add a
progress-bar component."

## Adding a Skill

Follow the [skill-authoring](./skill-authoring/SKILL.md) skill. Its checklist names the tables
that list a new skill.
