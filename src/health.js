export function checkPressure(sys, dia, limits) {
  if (sys >= 180 || dia >= 120)
    return { level: 'urgent', text: 'Very high. With chest pain, breathlessness, weakness, confusion or vision changes, call 112 now. Otherwise recheck in 5 minutes and, if still this high, contact a doctor today.' };
  if (sys >= limits.highSys || dia >= limits.highDia)
    return { level: 'high', text: 'Above your limit. Rest, recheck, and tell your doctor if it stays high.' };
  if (sys < limits.lowSys || dia < limits.lowDia)
    return { level: 'low', text: 'Below your limit. If you feel faint or unwell, get medical help now.' };
  return { level: 'ok', text: 'Within your limits.' };
}

export function summary(d) {
  const list = (a) => a.join(', ') || 'none recorded';
  const last = d.readings[0];
  return [
    `MiDoc health summary: ${d.name || 'name not set'}`,
    `Conditions: ${list(d.conditions)}`,
    `Allergies: ${list(d.allergies)}`,
    `Medications: ${list(d.medications)}`,
    last ? `Last blood pressure: ${last.sys}/${last.dia} (${last.at})` : 'No readings yet',
  ].join('\n');
}
