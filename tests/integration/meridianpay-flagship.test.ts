// Automated 15-step MeridianPay Flagship Integration Test (BE-11).
// Verifies the entire governance arc end-to-end against InMemoryAegisRepository.

import { describe, expect, it } from 'vitest';
import { InMemoryAegisRepository } from '../../src/adapters/storage-kvs/memory-repo';
import { AegisGovernanceService } from '../../src/application/governance-service';

const CLOUD_ID = 'meridianpay-test-cloud';
const releaseEng = { cloudId: CLOUD_ID, accountId: 'acc-dev1-rel', displayName: 'Aarav Mehta' };
const securityLead = { cloudId: CLOUD_ID, accountId: 'acc-dev2-sec', displayName: 'Priya Nair' };

describe('MeridianPay 15-Step Flagship Governance Flow (BE-11)', () => {
  it('blocks self-approval, invalidates on drift, blocks stale execution, then executes & verifies green hash chain', async () => {
    const repo = new InMemoryAegisRepository();
    const service = new AegisGovernanceService(repo);

    // Step 1: Release Engineer requests approval for REL-101 -> REVIEW (POL-SOD-001)
    const req1 = await service.requestGovernedAction(releaseEng, {
      targetExternalKey: 'REL-101',
      actionType: 'JIRA_TRANSITION_ISSUE',
      transitionName: 'Approved',
      rationale: 'All blockers green; requesting release approval.',
    });
    expect(req1.verdict).toBe('REVIEW');
    expect(req1.status).toBe('PENDING_APPROVAL');
    const appr1 = req1.approvals[0];

    // Step 2: Self-approval attempt MUST fail with SOD_VIOLATION
    const selfAttempt = await service.decideApproval(releaseEng, appr1.id, 'APPROVED', 'self approve');
    expect(selfAttempt.ok).toBe(false);
    if (!selfAttempt.ok) expect(selfAttempt.code).toBe('SOD_VIOLATION');

    // Step 3: Independent Security Lead grants approval bound to (A1, H1)
    const approved = await service.decideApproval(securityLead, appr1.id, 'APPROVED', 'Reviewed SEC-42 & QA-18.');
    expect(approved.ok).toBe(true);

    // Step 4: Security issue SEC-42 reopens -> Integrity Radar invalidates approval to STALE
    const radar = await service.handleJiraStatusChange(
      CLOUD_ID,
      'evt-sec-42-reopen',
      'SEC-42',
      'In Progress',
      'indeterminate'
    );
    expect(radar.invalidatedCount).toBe(1);

    // Duplicate event is safely deduplicated
    const dup = await service.handleJiraStatusChange(
      CLOUD_ID,
      'evt-sec-42-reopen',
      'SEC-42',
      'In Progress',
      'indeterminate'
    );
    expect(dup.deduplicated).toBe(true);

    // Step 5: Autonomous agent tries executing stale approval -> BLOCKED (H2 != H1)
    const blockedExec = await service.executeApprovedAction(
      releaseEng,
      req1.id,
      'idem-blocked-1',
      'MCP_AGENT',
      'mcp-meridian-release-bot'
    );
    expect(blockedExec.ok).toBe(false);
    expect(blockedExec.status).toBe('BLOCKED');

    // Step 6: Resolve SEC-42 back to Done -> Radar resolves finding
    await service.handleJiraStatusChange(CLOUD_ID, 'evt-sec-42-done', 'SEC-42', 'Done', 'done');
    const findingsAfterResolve = await service.listFindings(securityLead);
    expect(findingsAfterResolve.every((f) => f.status === 'RESOLVED')).toBe(true);

    // Step 7: Fresh approval request & independent sign-off -> execute & verify CONSUMED
    const req2 = await service.requestGovernedAction(releaseEng, {
      targetExternalKey: 'REL-101',
      actionType: 'JIRA_TRANSITION_ISSUE',
      transitionName: 'Approved',
      rationale: 'SEC-42 resolved; fresh request bound to new evidenceFingerprint.',
    });
    expect(req2.verdict).toBe('REVIEW');
    const appr2 = req2.approvals[0];

    const reApproved = await service.decideApproval(securityLead, appr2.id, 'APPROVED', 'Verified SEC-42 Done.');
    expect(reApproved.ok).toBe(true);

    const execOk = await service.executeApprovedAction(
      releaseEng,
      req2.id,
      'idem-exec-2',
      'MCP_AGENT',
      'mcp-meridian-release-bot'
    );
    expect(execOk.ok).toBe(true);
    expect(execOk.status).toBe('CONSUMED');

    // Step 8: Verify entire SHA-256 Evidence Ledger hash chain is intact
    const chain = await service.verifyLedger(securityLead);
    expect(chain.valid).toBe(true);
    expect(chain.checkedCount).toBeGreaterThanOrEqual(7);
  });
});
