# Final-Year Project Submission Checklist

Use this as a final gate before submission.

## 1) Product Readiness

- [ ] Core user journey works: sign up, sign in, open dashboard, view nearby restaurants, check in, check out.
- [ ] Error states are handled in UI (network failure, unavailable location, navigation failure).
- [ ] No blocking runtime errors on app startup.
- [ ] App runs on at least one target platform required by your module (Android, iOS, and/or web).

## 2) Code and Quality

- [ ] Type check passes: `npm run typecheck`.
- [ ] Test suite passes: `npm test`.
- [ ] Coverage report generated: `npm run test:coverage`.
- [ ] Any failing console warnings in tests are either fixed or justified in report limitations.
- [ ] No secrets committed (Supabase keys or other credentials managed via env/config appropriately).

## 3) Verification Evidence (Include in Appendix)

- [ ] Screenshot of passing tests summary.
- [ ] Screenshot/table of coverage summary.
- [ ] Short test matrix mapping key features to test files.
- [ ] 2-3 representative test case explanations (why they matter).

## 4) Report Completion

- [ ] Problem definition and scope are explicit.
- [ ] Requirements are listed and traceable to implementation.
- [ ] Architecture and design decisions are justified.
- [ ] Implementation section explains major modules.
- [ ] Testing and evaluation include results plus interpretation.
- [ ] Critical reflection includes limitations and future work.
- [ ] References and citations are complete and consistent.

## 5) Demo and Delivery Pack

- [ ] 5-10 minute demo script prepared (not improvised).
- [ ] Demo data and environment are prepped (no live setup risk).
- [ ] Repository is clean and pushed.
- [ ] README includes setup, run, and test commands.
- [ ] Submission artifact list matches module rubric (report, source code, video/slides if required).

## 6) Suggested Final Validation Run (Do This Last)

Run these commands immediately before submission and paste outputs/screenshots into appendix:

```bash
npm run typecheck
npm test
npm run test:coverage
```

If all three succeed and the report is complete, the project is submission-ready.
