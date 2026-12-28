# Participate — account-only inbox

## Deployment gate (required before publishing the replacement form)

EBS is static GitHub Pages with Firebase Auth and Firestore. A signed-in EBS account is not a GitHub access token; never embed an issue-writing GitHub token in the frontend. The account-only form stores submissions in the private Firestore collection `communitySubmissions`.

1. In the **early-buddhism-studies** Firebase project's Firestore Rules, merge the match in [community-submissions.rules.fragment](../firebase/community-submissions.rules.fragment) inside the existing database document match. Do not replace existing rules: study progression must keep working. If an overlapping broader rule grants access to this collection, constrain it before publishing. Rules combine with logical OR.
2. Use the Firebase Rules playground or an emulator to deny unauthenticated create/read, forged identity/receipt and editorial fields, cross-account read, invalid content, and client update/delete; permit a valid authenticated create and own-account get/query. A maintainer with appropriate Firebase Console IAM can read submissions and edit review fields independently of the client rules. Validate with a test account and a clearly marked disposable submission before enabling the public form.
3. Publish the rules and deploy the tested EBS change. Confirm the form gets an actual acknowledgement, the inbox shows the receipt on another browser with the same account, and a different account cannot read it. Remove the test record from the admin console. Do not claim operational delivery merely because browser fixture tests pass.
4. Existing Display preferences use `users/{uid}/study/reading-preferences` with the same envelope as study progress; also verify the account's existing rules allow its own preference document only.

## Editorial workflow

In Firebase Console > Firestore Database > Data, open `communitySubmissions` and filter by `status == pending`. Each document is identified by its random receipt and has category, selected scope/target, optional quote, message, receipt, owner UID and server timestamp. The UID is for private account ownership only; do not copy it or any account details into GitHub. Editorial users with Firebase project IAM may update `status` and add a plain-text `reply` after verification. Supported status values: pending, under-investigation, awaiting-editorial-review, resolved, closed-without-change. The site displays reply text without HTML interpretation.

The visitor does not need to visit GitHub. The legacy public issue tracker remains available for earlier issues and Vocabulary submissions. Existing GitHub Actions intake does not yet read Firestore; review of new private submissions is via this Firebase inbox. A future server-side bridge may create **sanitized**, explicitly agreed-to issues with a trusted server credential, never via a client token. No new scheduled AI task is created.

## Tests

`node --test scripts/test_research_feedback.mjs scripts/test_community_contributions.mjs` and the CI browser fixture `.github/fixtures/participate-account-smoke.html` exercise payload boundaries, authentication state, delayed acknowledgement, failed send and idempotent retry with a mock backend. They do not prove the production rules are deployed. Client-side throttling deters incidental repeats, not malicious abuse; review usage and consider server-side rate limiting/App Check if needed.
