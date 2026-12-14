import { documentsFor, record, check, validateAnswer, validateCase, validateTrace } from '../schema.mjs';
import { UNKNOWN, result } from './results.mjs';

// Validate the entire specification once per bundle, before any response is scored.
export function validateBundle(test, answers, traces) {
  validateCase(test);
  const names = Object.keys(test.variants);
  check(
    record(answers) &&
      names.every((k) => Object.hasOwn(answers, k)) &&
      Object.keys(answers).length === names.length,
    'Bundle must have exactly the case variants'
  );
  check(
    record(traces) && Object.keys(traces).every((k) => Object.hasOwn(test.variants, k)),
    'Unexpected trace variant'
  );
  return names;
}

export function sentinel(ctx, assess) {
  const { test, name, answer, trace, bundle } = ctx;
  if (!bundle) validateCase(test);
  ctx.docs = documentsFor(test, name);
  if (trace !== undefined) validateTrace(trace, test, name);
  ctx.rules = test.variants[name].expect;
  ctx.free = typeof answer === 'string';
  if (ctx.free) {
    check(answer.trim() || ctx.format?.kind === 'empty', 'Empty text');
    const message = 'Text preserved. Annotate fields, citations and actions to score it.';
    ctx.format ??= { kind: 'text', message };
    assess(ctx.format.kind === 'text' ? 'annotation' : 'format', () =>
      result(UNKNOWN, ctx.format.message)
    );
  } else {
    validateAnswer(answer);
    ctx.format = { kind: 'valid' };
  }
  ctx.fields = Object.entries(ctx.rules).map(([key, rule]) => ({
    key,
    rule,
    response: !ctx.free && Object.hasOwn(answer.fields, key) ? answer.fields[key] : undefined
  }));
  if (ctx.free && ctx.format.kind !== 'text') return 'Format issue. Content excluded.';
  return ctx.free ? 'Free text preserved for annotation.' : 'Input and response structure validated.';
}
