# Production dependency review · 0.1.0

Reviewed on 2026-12-16 while replacing the dashboard at base commit `8884ad932efeb3c404c5ac0ac51eb0b36269f6ce`. This concerns the newly generated X Demo checkout and lockfile, not an existing deployment.

The initial dependency path was `x-demo → pptxgenjs@4.0.1 → image-size@1.2.1`, recorded as a production dependency in the new, initially untracked `package-lock.json` (SHA-256 `1F1524F03AD97919DDD16C9CD71C1E605854D23FC3DEE38AA92D543D76B7EFD3`). The packages originate from the npm registry.

The npm audit report matched [GHSA-5p2g-fcmc-qvqq](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq) and [GHSA-w3rx-r6r6-pgpr](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr). Both describe image parser infinite loops and identify 2.0.3 as the first patched release. PptxGenJS declares `image-size: ^1.2.1`, so a lockfile refresh alone would remain in the affected major version.

This application is a browser editor with no Node.js data server. PptxGenJS marks `image-size` as `false` in its browser mapping; the browser export uses the browser code path. The lockfile still included the affected package, so a scoped npm override now requires `pptxgenjs → image-size: ^2.0.3`. It resolves to **2.4.0**, outside both affected ranges. No application Node.js image-processing API is exposed or supported.

Final `package-lock.json` SHA-256: `65769F8169F99EC8436F34919F4F8151098E3FDB256792EE7FAE7C0B493674DE`. This is the generated lockfile included in the 0.1.0 source commit; the original dashboard did not contain it.

Validation: production build, lint/type checking, model/storage tests, and browser tests including local images and PPTX downloads with the network disabled. `npm audit --omit=dev --audit-level=high` reports **0 vulnerabilities** after the override. This is not a claim that all software is vulnerability-free, nor a verification of a live deployment.
