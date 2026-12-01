import test from 'node:test';
import assert from 'node:assert/strict';
import { canViewDependentClaim } from '../src/claim-visibility.js';
import { listDependentClaims, findDependentClaim } from '../src/claim-status.js';

const routine = { id: 'SYN-ROUTINE', status: 'Processed', billed: 100, planPaid: 80, sensitive: false };
const sensitive = { id: 'SYN-SENSITIVE', status: 'Denied', billed: 900, planPaid: 0, sensitive: true };

test('001-US3-AS1: Sensitive adolescent claim is hidden, routine claim is visible', () => {
  // Test canViewDependentClaim directly
  assert.equal(
    canViewDependentClaim({ age: 16, confidential: false, sensitive: false }),
    true,
    'routine claim on 16yo is visible'
  );
  assert.equal(
    canViewDependentClaim({ age: 16, confidential: false, sensitive: true }),
    false,
    'sensitive claim on 16yo is hidden'
  );

  // Test integration with listDependentClaims
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 16, confidential: false },
    claims: [routine, sensitive]
  };
  const response = listDependentClaims(input);
  assert.deepEqual(
    response.claims.map((c) => c.id),
    ['SYN-ROUTINE'],
    'list contains only routine claim'
  );
});

test('001-US3-AS2: Claim is hidden when confidential status is unknown', () => {
  // Test canViewDependentClaim with unknown confidential (undefined)
  assert.equal(
    canViewDependentClaim({ age: 9, confidential: undefined, sensitive: false }),
    false,
    'claim hidden when confidential is undefined'
  );

  // Test canViewDependentClaim with unknown confidential (null)
  assert.equal(
    canViewDependentClaim({ age: 9, confidential: null, sensitive: false }),
    false,
    'claim hidden when confidential is null'
  );

  // Test integration with listDependentClaims
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 9, confidential: undefined },
    claims: [routine]
  };
  const response = listDependentClaims(input);
  assert.deepEqual(
    response.claims,
    [],
    'list is empty when confidential status is unknown'
  );
  assert.equal(response.count, 0, 'count is 0 when confidential status is unknown');
});

test('001-US3-AS3: All claims are hidden when dependent has confidential communication request', () => {
  // Test canViewDependentClaim
  assert.equal(
    canViewDependentClaim({ age: 9, confidential: true, sensitive: false }),
    false,
    'routine claim hidden when confidential is true'
  );
  assert.equal(
    canViewDependentClaim({ age: 9, confidential: true, sensitive: true }),
    false,
    'sensitive claim hidden when confidential is true'
  );

  // Test integration with listDependentClaims
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 9, confidential: true },
    claims: [routine, sensitive]
  };
  const response = listDependentClaims(input);
  
  // Compare to response for child with no claims
  const noClaimsResponse = listDependentClaims({
    authenticated: true,
    subscriber: true,
    dependent: { age: 9, confidential: false },
    claims: []
  });
  
  assert.deepEqual(
    response,
    noClaimsResponse,
    'response with confidential child matches response with no claims'
  );
});

test('001-US3-AS4: Hidden claim does not change list response', () => {
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 16, confidential: false },
    claims: [routine, sensitive]
  };

  const responseWithBoth = listDependentClaims(input);
  const responseWithRoutineOnly = listDependentClaims({
    ...input,
    claims: [routine]
  });

  assert.deepEqual(
    responseWithBoth,
    responseWithRoutineOnly,
    'response with hidden claim identical to response with routine claim only'
  );
  assert.deepEqual(
    responseWithBoth.claims.map((c) => c.id),
    ['SYN-ROUTINE'],
    'both responses contain only routine claim'
  );
  assert.equal(responseWithBoth.count, 1, 'count is 1 in both cases');
  assert.equal(responseWithBoth.billed, 100, 'billed total is 100 (routine only) in both cases');
});

test('001-US3-AS5: Adult privacy message appears whether claims exist or not', () => {
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 19, confidential: false },
    claims: [routine, sensitive]
  };

  const responseWithClaims = listDependentClaims(input);
  const responseWithNoClaims = listDependentClaims({
    ...input,
    claims: []
  });

  // Both responses must be identical
  assert.deepEqual(
    responseWithClaims,
    responseWithNoClaims,
    'response identical whether adult dependent has claims or not'
  );

  // Both must have adult privacy message
  assert.match(
    responseWithClaims.message,
    /private/i,
    'response with claims carries adult privacy message'
  );
  assert.match(
    responseWithNoClaims.message,
    /private/i,
    'response without claims carries adult privacy message'
  );

  // Claims must be empty in both
  assert.deepEqual(
    responseWithClaims.claims,
    [],
    'claims array is empty for adult dependent with claims'
  );
  assert.deepEqual(
    responseWithNoClaims.claims,
    [],
    'claims array is empty for adult dependent without claims'
  );
});

test('001-US3-AS6: Hidden claim lookup returns 404 like non-existent claim lookup', () => {
  const input = {
    authenticated: true,
    subscriber: true,
    dependent: { age: 16, confidential: false },
    claims: [routine, sensitive]
  };

  // Lookup sensitive claim (hidden)
  const hiddenClaimResponse = findDependentClaim(input, 'SYN-SENSITIVE');

  // Lookup non-existent claim
  const missingClaimResponse = findDependentClaim(input, 'SYN-MISSING');

  // Both must be 404
  assert.equal(
    hiddenClaimResponse.status,
    404,
    'hidden claim lookup returns 404'
  );
  assert.equal(
    missingClaimResponse.status,
    404,
    'non-existent claim lookup returns 404'
  );

  // Bodies must be identical
  assert.deepEqual(
    hiddenClaimResponse.body,
    missingClaimResponse.body,
    'hidden claim and missing claim return identical 404 bodies'
  );
});
