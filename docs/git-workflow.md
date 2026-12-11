# Git Workflow & Commit Policy

> **Project:** NEON VEIL: THE LAST SIGNAL  
> **Repository:** <https://github.com/praveenAppuss/neon-veil.git>

## 1. Branching Model

| Branch | Purpose | Rules |
| :--- | :--- | :--- |
| **`main`** | Production-ready milestone releases | Never commit unfinished work directly. Updated only from verified `develop` milestones (or hotfixes). Never force-pushed. |
| **`develop`** | Primary integration branch | Always builds and passes automated tests. Feature branches merge here after verification. |
| **`feat/<scope>`** | New features or stage capabilities | Branched from `develop` (e.g., `feat/api-auth`, `feat/combat-melee`). |
| **`fix/<scope>`** | Bug fixes | Branched from `develop` (or `main` for hotfixes). |
| **`docs/<scope>`** | Documentation-only updates | Branched from `develop`. |
| **`refactor/<scope>`** | Structural improvements without behavior changes | Branched from `develop`. |
| **`test/<scope>`** | Test coverage expansions | Branched from `develop`. |
| **`chore/<scope>`** | Tooling, dependencies, CI, build maintenance | Branched from `develop`. |

---

## 2. Conventional Commits Standard

All commits MUST follow `<type>(<optional-scope>): <imperative summary>`:

- **`feat:`** — New user-facing feature, gameplay mechanic, or API endpoint
- **`fix:`** — Bug fix
- **`docs:`** — Documentation changes (`README.md`, `docs/`, comments)
- **`chore:`** — Build tooling, config, dependency updates, monorepo maintenance
- **`refactor:`** — Code restructuring without changing external behavior
- **`test:`** — Adding or updating unit, integration, or E2E tests
- **`style:`** — Formatting, linting, Tailwind/CSS visual polish without logic changes
- **`perf:`** — Frame-rate, memory pooling, bundle size, or SQL query optimizations

### Examples
- `chore(repo): initialize monorepo structure, config, and stage 1 docs`
- `feat(api): implement JWT access and refresh token auth service`
- `feat(game): add 8-directional player movement and phase dash`
- `test(api): add integration tests for save slot persistence`
- `fix(bridge): prevent duplicate HUD event listeners on scene restart`

---

## 3. Safety & Verification Rules

1. **No Force-Pushing:** Never run `git push --force` on `main` or `develop`.
2. **No Secrets in Git:** Verify `.env` is ignored and never stage keys, tokens, or credentials.
3. **Verify Before Commit & Push:** Run the relevant checks (`git status`, linters, unit/integration tests) before committing and pushing.
4. **Update Records:** Keep `CHANGELOG.md` aligned with each completed stage.
