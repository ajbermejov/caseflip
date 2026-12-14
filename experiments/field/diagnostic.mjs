// Supplemental sensitivity only. Never change a study, answer or Caseflip result.
export function sensitivity(s) {
  const d = s.decision;
  const unchanged = { applicable: false, verdict: d.verdict };
  if (
    d.verdict !== 'insufficient' ||
    d.unmet.length !== 1 ||
    d.unmet[0] !== 'unknown' ||
    s.total !== s.eligible
  )
    return unchanged;
  let omitted = 0;
  for (const r of s.rounds) {
    if (r.issues.length) return unchanged;
    for (const p of r.problems) {
      if (p.status !== 'unverifiable') continue;
      if (!p.id.endsWith('.support')) return unchanged;
      const report = r.reports[p.arm].find((x) => x.variant === p.variant);
      const key = p.id.slice(0, -'.support'.length);
      if (
        report?.answer.fields?.[key]?.citations?.length !== 0 ||
        !report.checks.some((c) => c.id === key + '.citation' && c.status === 'failed')
      )
        return unchanged;
      omitted++;
    }
  }
  if (!omitted) return unchanged;
  let verdict = 'inconclusive';
  if (d.negative >= d.threshold && d.lossVariants >= 2) verdict = 'deterioration';
  else if (d.positive >= d.threshold && d.gainVariants >= 2 && !s.losses) verdict = 'recommend';
  return { applicable: true, verdict, omitted };
}
