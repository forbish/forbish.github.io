# Working in this project

Run the Matt Pocock setup skill once at project inception when available. Use these conventions directly when the plugin is absent. Update existing CLAUDE.md or AGENTS.md in place. Create AGENTS.md when neither exists.

## Agent skills

### Issue tracker

Follow the existing tracker. For a new setup, suggest GitHub Issues on a verified original with Issues enabled. Otherwise use locally excluded `.scratch/<feature>/`. See the [issue tracker](docs/agents/issue-tracker.md).

### Triage labels

Use the [five triage states](docs/agents/triage-labels.md). Labels and comments never authorize publication, access or deployment.

### Domain docs

Start with one glossary and decision log. Follow [domain guidance](docs/agents/domain.md) when the project has several contexts.

## Delivery

Read DEVELOPERS.md. Clarify ambiguous requirements, agree observable examples, split work into testable changes and reproduce bugs before fixing them. Verify through real interfaces. Follow the [handoff checklist](docs/agents/issue-tracker.md#finish-a-handoff) for delegated work. Review behavior separately from project standards. Report evidence, residual risk and recovery in the PR. Respect explicit holds and existing ownership.

Run python scripts/check.py before handoff. Keep local review records out of Git. See [development notes](DEVELOPERS.md) for scope and verification.
