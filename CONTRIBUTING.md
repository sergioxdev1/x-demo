# Contributing to X Demo

Use Node.js 22.13+ and npm. Run `npm ci`, then `npm run dev`. Before opening a pull request, run `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` with Chrome installed, or Chromium in CI.

Keep the interface in Spanish, runtime assets local and online/offline behavior consistent. Changes to saved data must include a migration or backward-compatible reader. Validate untrusted imports and never execute imported markup or depend on remote images for offline documents.

For bug reports, include browser/version, steps, expected behavior and connection state. Do not post private presentations or credentials. Report security issues privately through https://pixcomp.com/contacto/ before publishing sensitive details.

Contributions to covered files are made under MPL-2.0. Preserve dependency license notices.
