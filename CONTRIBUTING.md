# Contributing

Thank you for helping. Issues and pull requests are welcome in English or Spanish. Participation follows the [code of conduct](CODE_OF_CONDUCT.md).

## Before you open an issue

- Search open and closed issues first.
- One problem or idea per issue.
- For a bug, give the page address (or a minimal example), browser and version, ReadBetter version, article language, what you expected and what happened.
- Do not paste private pages, credentials or personal data. Do not paste long copyrighted text: the sentence that fails is enough.
- Security problems go through the [security policy](SECURITY.md), not a public issue.

## Before a pull request

For anything bigger than a small fix, open an issue first.

```sh
npm install
npm test
npm run test:e2e      # needs Chrome; also uses LibreWolf or Firefox if installed
npm run lint:firefox  # only the warnings from vendor/ are accepted
```

- Plain JavaScript, no transpiler or bundler. Identifiers in English; comments and test texts in Spanish.
- Interface strings go in both `src/_locales/en` and `src/_locales/es`.
- A new typography rule needs a case that changes and one that must not. Punctuation and spaces may change, words and figures never. When in doubt, leave the text alone.
- Note user-visible changes under "Unreleased" in the [changelog](CHANGELOG.md).
- Keep one topic per pull request.

The full technical rules are in [AGENTS.md](AGENTS.md) (in Spanish).

## Rules for a browser extension

- Ask for the fewest permissions. A new permission or `host_permissions` needs discussion first.
- No remote code, no `eval`, no `innerHTML` with page content.
- No telemetry and no new network requests.
- No minified or bundled code: store reviewers must be able to read what ships.
- A new dependency must be GPLv3 compatible and ship its license.

## AI-assisted contributions

They are welcome, as most of this project was written that way. You are responsible for what you submit: read it, test it and be able to explain it.

## License

Contributions are licensed under [GPL-3.0-or-later](LICENSE).
