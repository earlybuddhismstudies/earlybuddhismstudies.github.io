# EBS Pages publication

The publication workflow is separate from editorial and research workflows.
It uses one concurrency group with cancellation disabled for the active run.
Requests waiting for that group may be coalesced; the next running job checks
out current main, so intermediate revisions do not need independent deployments.

## Activation and rollback

1. Confirm this workflow and its helper landed on main.
2. In repository Settings > Pages > Build and deployment > Source, select
   GitHub Actions. This is a repository setting, not a content change.
3. Run EBS Pages publication on main. Confirm the deployment and its public
   marker at https://earlybuddhismstudies.github.io/ebs-publication.json .
4. If rollback is necessary, select Deploy from a branch, main, / (root).
   The helper automatically returns to legacy branch build requests; the
   custom publisher skips deployment in legacy mode. Do not reset main.

The workflow uses the GitHub Pages Jekyll renderer rather than a different
site generator. It marks the artifact with the checked-out commit and polls
the live marker after deployment. A successful dispatch is not publication.
Pushes by GITHUB_TOKEN do not trigger ordinary push workflows, so the common
request helper explicitly dispatches the publisher. A 15-minute scheduled
check also catches missed requests and retries unverified deployments. GitHub
scheduling/runner availability can introduce additional delay. No-op checks
skip the build if the live marker already matches main.

Inspect Actions > EBS Pages publication for failures, and the marker for the
actual public revision; the event SHA of a coalesced run may differ from the
checked-out revision. The publisher does not push to main, modify research
material, or bypass the independent quality checks of the page factory.
