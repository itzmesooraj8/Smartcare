# SmartCare portfolio demo

SmartCare is a full-stack telehealth MVP: patients book visits, clinicians confirm and complete them, and patients can read a signed visit summary. The integrated implementation uses React, FastAPI, PostgreSQL and LiveKit.

## Run the recruiter preview

Build with Node.js 22 or newer:

```sh
npm ci
npm run build:demo
```

Open `dist-demo/SmartCare-MVP-Demo.html` in a browser. It is a single file: no credentials, running server, internet connection, or real patient data. It starts in the Patient workspace.

1. Choose an example time and select **Book visit**.
2. Switch to **Doctor** and select **Confirm visit**.
3. Optionally switch back to **Patient** to see that the same example visit is confirmed.
4. In **Doctor**, select **Complete visit**.
5. In **Patient**, open **Open example visit summary**.
6. **Restart demo** resets the example. The **Admin** workspace is a separate clinician-review example.

The recruiter preview simulates the workflow in browser memory. It does not start a call, persist an appointment, verify a real clinician, or handle medical data.

## Verify the real implementation separately

[GitHub Actions on `0ea8b53`](https://github.com/itzmesooraj8/Smartcare/actions/runs/51366510263) ran the integrated browser flow against disposable PostgreSQL and LiveKit with synthetic data and media devices. The scenario approves a clinician, books and confirms a visit, verifies two-way media and re-entry, completes the visit, and lets the patient read the signed summary. See [the browser test](../e2e/visit.spec.ts) and the [CI setup](../.github/workflows/ci.yml).

To independently test the standalone demo after installing dependencies:

```sh
npx playwright install chromium
npm run test:demo
```

That test opens the single file offline at desktop and mobile widths, walks both roles, opens the summary, verifies review and reset, and checks that the preview attempted no HTTP requests.

## Talk track

> SmartCare demonstrates an end-to-end telehealth visit: booking, clinician confirmation, a video visit, and a patient-visible summary. The offline preview shows the workflow without real data; the separate integration test exercises the live browser, API, PostgreSQL and LiveKit path.

A useful design decision to discuss: enforcing appointment overlap rules in PostgreSQL, so concurrent requests are handled even when they arrive from different browsers. Explain what you personally implemented and point to its test.

Do not present a browser simulation, passing CI, or a [staging dry run](https://github.com/itzmesooraj8/Smartcare/actions/runs/51367247092) as a production deployment, clinical validation, or compliance certification.
