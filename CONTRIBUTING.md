# Contributing to Tesoro

Thanks for your interest in contributing to this project! 🎉

## 🚀 Ways to contribute

### 🐛 Report bugs

- Use the [Issues tab](https://github.com/iangelmanuel/tesoro-app/issues)
  with the **Bug report** template
- Describe the problem clearly and include steps to reproduce it
- Mention your operating system and browser
- **Never** include real financial data or keys in an issue

### 💡 Suggest improvements

- Open an issue with the **Feature request** template
- Explain what problem it solves and why it would be useful
- Say whether it applies to _Personal_, _Business_ or both

### 🔐 Vulnerabilities

Don't report them in a public issue: follow [SECURITY.md](SECURITY.md).

### 🛠️ Contribute code

1. **Fork** the repository
2. **Clone** your fork locally
3. **Create** a branch (`git checkout -b feat/my-feature`)
4. **Make** your changes
5. **Check** with `pnpm check`, `pnpm eslint`, `pnpm prettier:check` and
   `pnpm test`
6. **Commit** following [Conventional Commits](#-commit-structure)
7. **Push** your branch (`git push origin feat/my-feature`)
8. **Open** a Pull Request against `master`

## 📋 Development environment

### Prerequisites

- **Node.js** ≥ 26.13.0
- **pnpm** 12.18.0
- **Git**
- A [Supabase](https://supabase.com/dashboard) project for development

### Setup

```bash
# 1. Fork and clone the repository
git clone https://github.com/your-username/tesoro-app.git
cd tesoro-app

# 2. Set up the environment variables
cp .env.example .env.local
# Edit .env.local with the URL and publishable key of your Supabase project

# 3. Install the dependencies
pnpm install

# 4. Start the development server
pnpm dev
```

> Always use a **development** Supabase project, never the production one,
> and test data instead of your real finances.

Migrations, Auth settings and the OAuth providers are in
[docs/installation.md](docs/installation.md).

## 🎨 Code standards

### Tools

- **TypeScript** in `strict` mode: static typing required
- **ESLint** (`eslint-config-next` + `eslint-config-prettier`), with the
  layer and package boundaries, kebab-case file names and the 400-lines-per-file
  warning
- **Prettier** with automatic import and Tailwind class ordering
- **Vitest** for pure logic, with `*.test.ts` next to the module

```bash
pnpm check            # types
pnpm eslint           # lint
pnpm prettier:check   # formatting
pnpm prettier         # format
pnpm test             # tests
```

### Architecture

Before adding code, read [docs/architecture.md](docs/architecture.md): where
each file goes, the direction of dependencies, the anatomy of a feature,
naming, tests and the PR checklist.

### Language

- **English**: documentation, specs, commits, PRs, issues and code comments.
- **Spanish (`es-CO`)**: the app interface and every text the user sees,
  until i18n arrives.
- Older Spanish comments are translated when you touch the file.

### Naming conventions

- **Files**: kebab-case (`transaction-list.tsx`)
- **Components**: PascalCase (`TransactionList`)
- **Variables and functions**: camelCase (`monthlyBalance`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_CATEGORIES`)
- **Routes**: kebab-case (`/sign-in`)
- **SQL tables and columns**: snake_case (`workspace_id`)

### Centralized configuration

Brand, route and SEO data live in `src/config/site.ts` (`SITE`). Don't
duplicate brand texts, URLs or metadata in components: read them from `SITE`.
For each page's metadata use `buildMetadata()` from `src/libs/seo.ts`.

### Next.js

This project uses a recent version of Next.js with changes from earlier
versions. Before writing code, read the relevant guide in
`node_modules/next/dist/docs/` (see [AGENTS.md](AGENTS.md)).

### Database

- Every table with user data must have **RLS enabled** with explicit
  policies.
- Schema changes go in versioned migrations, never edited by hand in the
  production dashboard.
- The `service_role` key is never used in code that reaches the client.

## 📝 Commit structure

### Format

```
type(scope): description

[optional body]

[optional footer]
```

### Types

- `feat`: new feature
- `fix`: bug fix
- `docs`: documentation
- `style`: formatting (no logic changes)
- `refactor`: refactoring
- `perf`: performance improvement
- `test`: tests
- `chore`: maintenance, dependencies, configuration

### Examples

```bash
feat(dashboard): add workspace switcher to aside
fix(auth): redirect to sign-in when session expires
docs(readme): update environment variables table
chore(deps): bump next to 16.4.3
```

## 🧪 Quality

### Before committing

- [ ] `pnpm check` with no errors
- [ ] `pnpm eslint` with no errors
- [ ] `pnpm prettier:check` with no pending changes
- [ ] `pnpm test` passes
- [ ] `pnpm build` finishes successfully
- [ ] Changes are responsive
- [ ] Works in light and dark mode
- [ ] Works in the _Personal_ and _Business_ workspaces (if applicable)

### Pull Request checklist

- [ ] Descriptive title following Conventional Commits
- [ ] Description of the changes and their motivation
- [ ] Screenshots if there are visual changes
- [ ] Related issues mentioned
- [ ] Migrations and RLS policies included if the database changed
- [ ] `CHANGELOG.md` and documentation updated if applicable

## 🌟 Priority areas

### High priority

- 🐛 **Bug fixes**
- 🔐 **Security and data privacy**
- ♿ **Accessibility**
- 📱 **Responsive experience**

### Medium priority

- ✨ **New features** from the [roadmap](README.md#roadmap)
- 📊 **Charts and data visualization**
- 🧮 **Improvements to the score and recommendations**

### Low priority

- 📝 **Documentation**
- 🧹 **Refactoring**
- 🎯 **DX improvements**

## 💬 Communication

- **GitHub Issues**: bugs and features
- **GitHub Discussions**: general questions and ideas
- **Pull Requests**: code review
- **Email**: [iangelmanuel02@gmail.com](mailto:iangelmanuel02@gmail.com) for
  urgent matters

### Code of conduct

- Be respectful and constructive
- Accept constructive criticism
- Help other contributors
- Keep the environment inclusive and welcoming

## 📄 License

By contributing you agree that your code is published under the project's
[MIT license](LICENSE).

## 🎁 Recognition

Contributors will be recognized in:

- GitHub's contributors list
- The CHANGELOG
- The README

## 📚 Resources

- [Next.js](https://nextjs.org/docs)
- [React](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Supabase](https://supabase.com/docs)

---

Thanks for contributing and making this project better for everyone! 🙌

**Questions?** Open an issue or write to me directly.
