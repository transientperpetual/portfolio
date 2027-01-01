# Required checks on main

[main.json](main.json) requires an up-to-date PR with passing checks before merging. Solo maintainers can merge without a second reviewer. The rule blocks force pushes and deletion and has no bypass actors. Committing this file does not activate it.

## One-time owner setup

1. In the [Vercel project](https://vercel.com/iamjangidankit-gmailcoms-projects/jangidankit-web/settings/deployment-protection), open **Settings → Deployment Protection → Protection Bypass for Automation**. Generate a project secret. Keep preview protection enabled. See [Vercel's instructions](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation).
2. Save that value as `VERCEL_AUTOMATION_BYPASS_SECRET` in [GitHub Actions repository secrets](https://github.com/transientperpetual/portfolio/settings/secrets/actions/new). Never paste the value into a PR or commit. Rerun the failed hosted job after adding the secret.
3. Once the setup PR checks pass, download [main.json](main.json). Open [GitHub Rulesets](https://github.com/transientperpetual/portfolio/settings/rules) and choose **New ruleset → Import a ruleset**. Select the JSON, confirm **Active** and save. Confirm the PR shows required checks named `verify`, `preview` and `hosted-preview`. Update the live rule if renaming jobs.

Alternatively, for step 3 only, run from the setup branch as repository admin:

```sh
gh api --method POST repos/transientperpetual/portfolio/rulesets --input .github/rulesets/main.json
gh api repos/transientperpetual/portfolio/rules/branches/main
```

## Checks and cost

- `verify` checks lint, types, unit tests, production compilation, metadata, generated assets and ISR recovery.
- `preview` starts a local production build with fixtures on the standard GitHub runner. Chrome checks real WebGL drawing, failure cases, mobile layouts, keyboard controls, article navigation and Web Vitals. Missing metrics and CLS above 0.1 fail this job. Other timings are logged because software rendering varies. Run `npm ci && npm run build && npm run test:preview` locally with Chrome and port 35431 available.
- `hosted-preview` checks the Vercel deployment for the PR head commit. It checks mobile navigation, live articles and media. Missing credentials or a missing deployment fail this job. It only runs on trusted same-repository PRs. Fork and Dependabot PRs run the other two checks without secrets. Keep repository write access restricted to trusted contributors. Update the deployment domain checks if changing Vercel projects or teams.

[Standard GitHub runners are free on public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). The workflow uploads no artifacts and uses no paid runner, cloud browser, or Actions dependency cache. Hosted tests use the existing preview and consume [Vercel Hobby](https://vercel.com/docs/plans/hobby) quota. Revisit the workflow before switching to a paid hosting plan or making the repository private.
