## Summary

<!-- Briefly describe what this PR changes and why. -->

## Checks

- [ ] `npm run test:ci` passes locally
- [ ] `node scripts/check-lockfile.js` passes (if dependencies changed)
- [ ] Updated `app/i18n.js` (`ko`, `zh-Hans`, `zh-Hant`) if any `tr(...)` UI text changed
- [ ] Kept `package.json` / `package-lock.json` versions unchanged (releases are versioned separately by maintainers)
- [ ] Verified no API keys, personal info, or local logs are included
