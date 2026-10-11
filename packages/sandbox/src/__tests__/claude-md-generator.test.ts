import { describe, it, expect } from 'vitest';
import { generateClaudeMd } from '../claude-md-generator.js';
import type { TaskInput, PlanTier } from '@manusru/shared';
import { PLAN_LIMITS } from '@manusru/shared';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeTask(overrides: Partial<TaskInput> = {}): TaskInput {
  return {
    taskId: '00000000-0000-0000-0000-000000000001',
    text: 'Perform a test task',
    files: [],
    template: null,
    ...overrides,
  };
}

// ── generateClaudeMd ──────────────────────────────────────────────────────────

describe('generateClaudeMd', () => {
  describe('generic task (template: null)', () => {
    it('includes the task text verbatim', () => {
      const task = makeTask({ text: 'Analyse sales data for Q1' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('Analyse sales data for Q1');
    });

    it('includes the task ID', () => {
      const task = makeTask({ taskId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
    });

    it('includes the generic strategy heading', () => {
      const task = makeTask({ template: null });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Выполнение задачи');
    });

    it('does not include other strategy headings', () => {
      const task = makeTask({ template: null });
      const md = generateClaudeMd(task, 'free');

      expect(md).not.toContain('## Стратегия: Исследование');
      expect(md).not.toContain('## Стратегия: Разработка кода');
    });
  });

  describe('research template', () => {
    it('includes the research strategy heading', () => {
      const task = makeTask({ template: 'research' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Исследование');
    });

    it('mentions parallel agents and report artifact', () => {
      const task = makeTask({ template: 'research' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('Task');
      expect(md).toContain('/artifacts/report.md');
    });

    it('does not include other strategy headings', () => {
      const task = makeTask({ template: 'research' });
      const md = generateClaudeMd(task, 'free');

      expect(md).not.toContain('## Стратегия: Разработка кода');
      expect(md).not.toContain('## Стратегия: Выполнение задачи');
    });
  });

  describe('code template', () => {
    it('includes the code strategy heading', () => {
      const task = makeTask({ template: 'code' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Разработка кода');
    });

    it('mentions Plan/Implement/Test steps', () => {
      const task = makeTask({ template: 'code' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('**Plan**');
      expect(md).toContain('**Implement**');
      expect(md).toContain('**Test**');
    });

    it('mentions /artifacts/ as the delivery directory', () => {
      const task = makeTask({ template: 'code' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('/artifacts/');
    });
  });

  describe('browse template', () => {
    it('includes the browse strategy heading', () => {
      const task = makeTask({ template: 'browse' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Браузерный сбор данных');
    });

    it('asks to check browser and network availability', () => {
      const task = makeTask({ template: 'browse' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('разрешён ли сетевой доступ');
    });
  });

  describe('webapp template', () => {
    it('includes the webapp strategy heading', () => {
      const task = makeTask({ template: 'webapp' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Веб-приложение');
    });

    it('mentions port 8080', () => {
      const task = makeTask({ template: 'webapp' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('8080');
    });
  });

  describe('document template', () => {
    it('includes the document strategy heading', () => {
      const task = makeTask({ template: 'document' });
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('## Стратегия: Создание документа');
    });
  });

  describe('plan tier limits', () => {
    const tiers: PlanTier[] = ['free', 'starter', 'pro', 'business'];

    it.each(tiers)('%s plan: includes correct maxParallel limit', (tier) => {
      const task = makeTask();
      const md = generateClaudeMd(task, tier);
      const expected = String(PLAN_LIMITS[tier].maxParallel);

      expect(md).toContain(expected);
    });

    it.each(tiers)('%s plan: names the configured FM model, independent of plan tier', (tier) => {
      const task = makeTask();
      const md = generateClaudeMd(task, tier, 'owner/selected-model');

      expect(md).toContain('owner/selected-model');
      expect(md).not.toContain(`**${PLAN_LIMITS[tier].model}**`);
    });

    it('free plan: timeout is 10 мин', () => {
      const task = makeTask();
      const md = generateClaudeMd(task, 'free');

      expect(md).toContain('10 мин');
    });

    it('starter plan: timeout is 20 мин', () => {
      const task = makeTask();
      const md = generateClaudeMd(task, 'starter');

      expect(md).toContain('20 мин');
    });

    it('pro plan: timeout is 30 мин', () => {
      const task = makeTask();
      const md = generateClaudeMd(task, 'pro');

      expect(md).toContain('30 мин');
    });

    it('business plan: timeout is 60 мин', () => {
      const task = makeTask();
      const md = generateClaudeMd(task, 'business');

      expect(md).toContain('60 мин');
    });
  });

  describe('task with attached files', () => {
    it('always contains task text regardless of files', () => {
      const task = makeTask({
        text: 'Analyse the uploaded CSV',
        files: [
          { name: 'data.csv', content: Buffer.from('a,b\n1,2'), size: 7 },
          { name: 'readme.txt', content: Buffer.from('hello'), size: 5 },
        ],
      });
      const md = generateClaudeMd(task, 'free');

      // The generator embeds the task text; file listing is not currently
      // part of generateClaudeMd but the task text should still be present.
      expect(md).toContain('Analyse the uploaded CSV');
    });
  });

  describe('output structure', () => {
    it('starts with the МанусРУ Agent Context heading', () => {
      const md = generateClaudeMd(makeTask(), 'free');

      expect(md.trimStart()).toMatch(/^# МанусРУ Agent Context/);
    });

    it('contains the /artifacts/ directory reference', () => {
      const md = generateClaudeMd(makeTask(), 'free');

      expect(md).toContain('/artifacts/');
    });

    it('contains the /workspace/ working directory reference', () => {
      const md = generateClaudeMd(makeTask(), 'free');

      expect(md).toContain('/workspace/');
    });

    it('mentions summary.md as a required output file', () => {
      const md = generateClaudeMd(makeTask(), 'free');

      expect(md).toContain('/artifacts/summary.md');
    });
  });
});
