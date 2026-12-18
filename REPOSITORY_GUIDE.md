# Repository guide

Gym website and training tools for exploring classes, memberships and workout planning.

## Start here

- [README.md](README.md) — project overview, setup and usage.
- [CONTRIBUTING.md](CONTRIBUTING.md) — preparing and verifying changes.
- [AGENTS.md](AGENTS.md) — instructions for coding agents.

## Project references

- [LICENSE](LICENSE)
- [replit.md](replit.md)

See [docs/](docs/) for the existing documentation and supporting assets.

## Setup and verification sources

Follow the README’s setup order. These checked-in files define dependencies and available commands; choose checks for the component you changed. Their presence does not mean every command was run in this documentation update.

- [artifacts/api-server/package.json](artifacts/api-server/package.json)
- [artifacts/dotfit/package.json](artifacts/dotfit/package.json)
- [artifacts/mockup-sandbox/package.json](artifacts/mockup-sandbox/package.json)
- [lib/api-client-react/package.json](lib/api-client-react/package.json)
- [lib/api-spec/package.json](lib/api-spec/package.json)
- [lib/api-zod/package.json](lib/api-zod/package.json)
- [lib/db/package.json](lib/db/package.json)
- [lib/integrations-openrouter-ai/package.json](lib/integrations-openrouter-ai/package.json)
- [package.json](package.json)
- [scripts/package.json](scripts/package.json)

Review [.github/workflows/](.github/workflows/) for CI entry points and required environments. Do not trigger deployment or external-service steps merely to validate documentation.

## Maintenance rules

- Keep one authoritative explanation per topic. Link to it instead of copying setup steps, metrics or policies into several files.
- Update documentation with the behavior it describes. Check commands against the current manifest and configuration; state required services, environment variables and demo limitations.
- Use relative links for repository files and descriptive link labels. Keep images in the existing asset directory and provide meaningful alternative text.
- Preserve working files, project-specific instructions, historical evidence and existing licenses. Move or remove files only after checking references, builds and published URLs.
- Keep credentials, personal data, local session exports and private operational notes out of committed documentation. Use placeholder values in examples.
- Test the affected behavior and documentation links. Report what ran, what passed and what still needs an external service or human decision; a local pass is not a deployment or merge.
- Keep changes within the requested scope. Repository documentation does not authorize publication, external messages, permission changes or scheduled jobs.

## Documentation to add when needed

Keep README, CONTRIBUTING, AGENTS and this guide at the root. Put longer setup, architecture, API and operational notes under the existing documentation directory. Add a changelog when there are user-facing releases; record real changes rather than an invented history. Preserve the chosen license and security-reporting policy; do not invent either. Add a code of conduct only with a real enforcement process.

For an installable skill, keep its SKILL.md with the skill, preserve its invocation and frontmatter, and link supporting references. For an agent or service, document its actual entry point, configuration, permissions, tests and failure behavior. Do not create empty skill or agent folders merely to match a template.
