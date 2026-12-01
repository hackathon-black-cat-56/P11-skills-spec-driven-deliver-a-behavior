// Decides whether a subscriber may see one claim of a dependent.
// The approved rules are in openspec/changes/implement-dependent-privacy/specs/member-claim-privacy/spec.md.
export function canViewDependentClaim({ age, confidential, sensitive }) {
  // Hide if age is unknown, negative, or not a whole number
  if (!Number.isInteger(age) || age < 0) {
    return false;
  }

  // Hide if confidential is unknown (must be an explicit boolean)
  if (typeof confidential !== 'boolean') {
    return false;
  }

  // Hide if sensitive is unknown (must be an explicit boolean)
  if (typeof sensitive !== 'boolean') {
    return false;
  }

  // Hide if confidential communication request
  if (confidential === true) {
    return false;
  }

  // Hide if adult dependent (18 or older)
  if (age >= 18) {
    return false;
  }

  // Show all claims for children under 13
  if (age < 13) {
    return true;
  }

  // For adolescents 13-17: show only non-sensitive claims
  if (age >= 13 && age < 18) {
    return sensitive === false;
  }

  // Should not reach here given the checks above
  return false;
}
