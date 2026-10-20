'use strict';

const CADENCE_MS = 3000;
const WINDOW_MS = 120000;
const MAX_POLLS = 40;
const MAX_ORIGINAL_READS = 40;
const MAX_HANDLE_OPS = 81; // 40 discoveries + 40 original reads + one post-seal read.
const fail = (name) => { throw Object.assign(new Error(name), { name }); };

class AuditWindow {
  constructor(admittedAt, productDeadlineAt, clock = Date.now, limits = {}) {
    if (!Number.isFinite(admittedAt) || typeof clock !== 'function') fail('AuditWindowClockInvalid');
    this.clock = clock;
    this.startedAt = clock();
    this.admissionCutoff = admittedAt + WINDOW_MS;
    this.cutoff = this.admissionCutoff;
    this.clamp(productDeadlineAt);
    this.cadenceMs = limits.cadenceMs ?? CADENCE_MS;
    this.maxPolls = limits.maxPolls ?? MAX_POLLS;
    this.maxOriginalReads = limits.maxOriginalReads ?? MAX_ORIGINAL_READS;
    this.maxHandleOps = limits.maxHandleOps ?? MAX_HANDLE_OPS;
    if (!Number.isInteger(this.cadenceMs) || this.cadenceMs < 100
      || !Number.isInteger(this.maxPolls) || this.maxPolls < 1 || this.maxPolls > 40
      || !Number.isInteger(this.maxOriginalReads) || this.maxOriginalReads < 1 || this.maxOriginalReads > 40
      || !Number.isInteger(this.maxHandleOps) || this.maxHandleOps < 1 || this.maxHandleOps > 81)
      fail('AuditWindowLimitsInvalid');
    this.polls = 0;
    this.originalReads = 0;
    this.handleOps = 0;
    this.lastState = 'none';
  }

  clamp(deadlineAt) {
    const value = deadlineAt instanceof Date ? deadlineAt.getTime() : deadlineAt;
    if (Number.isFinite(value)) this.cutoff = Math.min(this.cutoff, value);
  }

  gate(deadlineAt) {
    this.clamp(deadlineAt);
    const now = this.clock();
    if (now >= this.cutoff) return { kind: 'elapsed', waitMs: 0 };
    if (this.polls >= this.maxPolls) {
      const remaining = this.cutoff - now;
      return remaining <= this.cadenceMs
        ? { kind: 'wait', waitMs: remaining }
        : { kind: 'poll_budget', waitMs: 0 };
    }
    const nextAt = this.startedAt + this.polls * this.cadenceMs;
    if (nextAt > now) return { kind: 'wait', waitMs: Math.min(nextAt - now, this.cutoff - now) };
    this.polls++;
    return { kind: 'poll', waitMs: 0 };
  }

  ensureWithin(deadlineAt) {
    this.clamp(deadlineAt);
    if (this.clock() >= this.cutoff) fail('TaskAuditObservationWindowElapsed');
  }

  remainingMs(deadlineAt) {
    this.ensureWithin(deadlineAt);
    const remaining = Math.floor(this.cutoff - this.clock());
    if (remaining <= 0) fail('TaskAuditObservationWindowElapsed');
    return remaining;
  }

  reserveHandle() {
    if (this.handleOps >= this.maxHandleOps) fail('TaskAuditHandleBudgetExceeded');
    this.handleOps++;
    this.ensureWithin();
  }

  reserveOriginalRead() {
    if (this.originalReads >= this.maxOriginalReads) fail('TaskAuditOriginalReadBudgetExceeded');
    this.originalReads++;
    this.ensureWithin();
  }

  mark(state) {
    if (!['not_executing', 'not_published', 'pending', 'complete'].includes(state))
      fail('TaskAuditStateInvalid');
    this.lastState = state;
  }

  safeSummary() {
    return { polls: this.polls, originalReads: this.originalReads, handleOps: this.handleOps,
      elapsedMs: Math.max(0, this.clock() - this.startedAt), lastState: this.lastState,
      cutoffSource: this.cutoff < this.admissionCutoff ? 'product' : 'admission',
      cadenceMs: this.cadenceMs, maxPolls: this.maxPolls };
  }
}

module.exports = { AuditWindow, CADENCE_MS, WINDOW_MS, MAX_POLLS, MAX_ORIGINAL_READS, MAX_HANDLE_OPS };
