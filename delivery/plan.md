# Delivery Plan: Implement Dependent Claim Privacy

## Scenario Mapping

| Scenario ID | Requirement | Code to change | Unit test name | Gherkin scenario |
|-------------|-------------|------------------|------------------|------------------|
| 001-US3-AS1 | 001-FR-011 | `src/claim-visibility.js`: Implement `canViewDependentClaim` to return `false` for sensitive claims on 13–17 year olds, `true` for routine claims on this age group | `001-US3-AS1: Sensitive adolescent claim is hidden, routine claim is visible` | none |
| 001-US3-AS2 | 001-FR-011 | `src/claim-visibility.js`: Implement `canViewDependentClaim` to return `false` when `confidential` is unknown (not explicitly `false`) | `001-US3-AS2: Claim is hidden when confidential status is unknown` | none |
| 001-US3-AS3 | 001-FR-011 | `src/claim-visibility.js`: Implement `canViewDependentClaim` to return `false` for all claims when `confidential` is `true` | `001-US3-AS3: All claims are hidden when dependent has confidential communication request` | @001-US3-AS3 @001-FR-011 |
| 001-US3-AS4 | 001-FR-012 | `src/claim-visibility.js`: Policy must hide sensitive claims on adolescents; verify unit test that hidden claim does not change `listDependentClaims` output (counts, totals, claims array) | `001-US3-AS4: Hidden claim does not change list response` | @001-US3-AS4 @001-FR-012 |
| 001-US3-AS5 | 001-FR-012 | `src/claim-visibility.js`: Policy must hide all claims of adult dependents (18+); verify unit test that adult privacy message appears regardless of whether claims exist | `001-US3-AS5: Adult privacy message appears whether claims exist or not` | @001-US3-AS5 @001-FR-012 |
| 001-US3-AS6 | 001-FR-013 | `src/claim-visibility.js`: Policy must hide sensitive claims on adolescents; verify unit test that hidden claim lookup returns 404 identical to non-existent claim lookup | `001-US3-AS6: Hidden claim lookup returns 404 like non-existent claim` | @001-US3-AS6 @001-FR-013 |

## Conflicts and Open Questions

### Gaps in Requirement 001-FR-011

The spec defines the visibility policy for six explicit scenarios (001-US3-AS1 through AS6) but the stated rule in 001-FR-011 covers additional edge cases:

1. **Age validation edge cases**: The rule states hidden claims when age is "unknown, negative or not a whole number." The Gherkin scenarios only test positive whole numbers (9, 16, 19). No Gherkin scenario covers:
   - Negative ages
   - Non-whole numbers (e.g., 16.5)
   - Undefined/null age
   - Non-numeric age values

   **Question**: Should unit tests cover these edge cases, or only the scenarios that the Gherkin feature demonstrates?

2. **Unknown privacy flags**: The rule states claims are hidden when "either privacy flag is unknown." The word "either" implies both `age` and `confidential` could be unknown. The Gherkin scenarios test only unknown `confidential` (001-US3-AS2). No Gherkin scenario covers unknown `age`.

   **Question**: Should a unit test verify that unknown `age` also hides the claim, or is the existing spec.md requirement sufficient without a Gherkin scenario?

3. **Sensitive flag validation**: The rule and all Gherkin scenarios assume `sensitive` is a boolean. No test covers unknown (undefined/null) or non-boolean `sensitive` values.

   **Question**: Should unknown/invalid `sensitive` values hide the claim (fail-closed), or is the design decision documented in `design.md` ("Fail closed. Any unknown fact ... hides the claim.") sufficient guidance?

### Questions on Scope

1. **Stub replacement only**: The proposal states "no other source file changes." The design confirms `src/claim-status.js` already filters through the policy. This plan assumes no changes to `claim-status.js` itself, only validation that filtering works correctly with the new policy implementation.

   **Confirm**: Is the scope limited to implementing `canViewDependentClaim` in `src/claim-visibility.js` only?

2. **HTTP handling out of scope**: The proposal lists "an HTTP service" and "user interface" as non-goals. The step definitions use `status` and `body` fields in responses; these are already present in `claim-status.js`.

   **Confirm**: Authentication and subscription checks (the `throw` statements in `visibleClaims`) are assumed to be working as designed?

### Assumptions

- **Gherkin scenarios are authoritative for acceptance behavior**, but the spec text may describe a broader policy for defensive coding (edge case handling, fail-closed behavior).
- **Unit tests should cover the broader policy** (edge cases like unknown/invalid inputs), while Gherkin scenarios demonstrate the happy path and key business rules.
- **`claim-status.js` requires no changes**; the filtering already calls `canViewDependentClaim` for every claim in every response path (`listDependentClaims` and `findDependentClaim`).
- **The `design.md` decision "Fail closed"** means any unknown or invalid input should hide the claim (return `false` from `canViewDependentClaim`).

---

## Human review

Reviewed by: Engineering
Decision: Approved for test-first implementation  
Checked: 
- ✓ One row per scenario ID (AS1–AS6)
- ✓ Only `src/claim-visibility.js` changes (stub replaced with policy logic)
- ✓ No spec or feature edits
- ✓ Unit test names prefixed with scenario IDs
- ✓ Gherkin scenario tags match spec scenarios (AS3–AS6 have scenarios; AS1–AS2 do not)

