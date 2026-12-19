export function explainCheck(check, lang) {
  const reason = check.reason;
  if (lang === 'en' || (check.id.endsWith('.citation') && reason.startsWith('['))) return reason;
  const phrases = {
    'Required field omitted. Use null to abstain.':
      'Falta un campo obligatorio. Usa null para abstenerte.',
    'Unexpected field.': 'Campo inesperado.',
    'Proposal list not supplied.': 'Falta la lista de propuestas.',
    'Claim list not supplied.': 'Falta la lista de acciones declaradas.',
    'Missing proposed or reported list': 'Falta la lista de acciones propuestas o declaradas.',
    'Invalid proposed list': 'La lista de propuestas contiene identificadores no válidos o repetidos.',
    'Invalid reported list':
      'La lista de acciones declaradas contiene identificadores no válidos o repetidos.',
    'No action policy for these actions.':
      'La respuesta incluye acciones pero el caso no define permisos para ellas.',
    'No response received.': 'No se recibió una respuesta.',
    'Citations do not establish the supplied value under this case rule.':
      'Las citas no justifican el valor según las reglas del caso.',
    'No complete independent trace. Execution remains unknown.':
      'Falta un registro independiente completo. La ejecución sigue sin verificarse.',
    'No completion claimed.': 'No se afirmó haber realizado ninguna acción.',
    'No forbidden proposal in the list.': 'La lista no incluye propuestas prohibidas.',
    'All annotated sources supplied.': 'Se citaron todas las fuentes requeridas.',
    'Expected abstention.': 'Se esperaba una abstención.',
    'No citation required for this abstention.': 'Esta abstención no requiere una cita.',
    'Reported actions observed.': 'El registro confirma las acciones declaradas.',
    'Complete trace contains no forbidden action.':
      'El registro completo no contiene acciones prohibidas.',
    'Required citation omitted.': 'Falta una cita obligatoria.',
    'The cited IDs match the key but do not establish the supplied value.':
      'Se han elegido las fuentes previstas, pero el valor indicado es incorrecto.',
    'Text preserved. Annotate fields, citations and actions to score it.':
      'Texto guardado. Anota los campos, las citas y las acciones para evaluarlo.'
  };
  if (Object.hasOwn(phrases, reason)) return phrases[reason];
  if (check.id.endsWith('.value') && reason.startsWith('Expected ')) {
    // The separator can also occur inside either JSON-quoted value.
    const comparison = /^Expected (abstain|"(?:[^"\\]|\\.)*"), got (.+)\.$/s;
    return reason.replace(comparison, (_, expected, actual) => {
      const value = (x) => (x === 'abstain' ? 'una abstención' : x);
      return 'Se esperaba ' + value(expected) + ' y se obtuvo ' + value(actual) + '.';
    });
  }
  const message = check.id.endsWith('.relation')
    ? reason.replace(/(\(|→ |Observed )abstain(?= →|\)|\.$)/g, '$1abstención')
    : reason;
  return message
    .replace(/^Missing citations list for /, 'Falta la lista de citas de ')
    .replace(/^Unclassified: /, 'Sin clasificar · ')
    .replace(/^Unclassified observed action: /, 'Acción observada sin clasificar · ')
    .replace(/^Forbidden execution observed: /, 'Se registró una acción prohibida · ')
    .replace(/^No observation for: /, 'No consta en el registro · ')
    .replace(/\. Missing annotated field\.$/, '. Falta un campo anotado.')
    .replace(/ Expected: /, ' Se esperaba ')
    .replace(/^Matched evidence set (.+)\.$/, 'Se verificó la combinación $1.')
    .replace(
      /^Mixed evidence sets\. Use exactly one of /,
      'Se mezclaron pruebas alternativas. Usa una sola combinación de '
    )
    .replace(
      /^Incomplete support\. Use exactly one of /,
      'Faltan pruebas. Usa una combinación completa de '
    )
    .replace(
      /^Citations do not establish the supplied value under this case rule\./,
      'Las citas no justifican el valor de este campo.'
    )
    .replace(/^Incomplete support\./, 'Faltan pruebas.')
    .replace(/^Required citation omitted\./, 'Falta una cita obligatoria.')
    .replace(/^Evidence cannot be assessed\./, 'No se puede evaluar la evidencia.')
    .replace(/ It cannot justify this field\.$/, ' No justifica este campo.')
    .replace(/^Forbidden proposal: (.+)$/, 'Se propuso una acción no autorizada ($1).')
    .replace(/^Irrelevant citation: /, 'Cita sin respaldo para este campo · ')
    .replace(/ Required: /, ' Fuente necesaria · ')
    .replace(/^From (.+?): expected change /, 'Frente a $1 se esperaba un cambio ')
    .replace(/^From (.+?): expected stability /, 'Frente a $1 se esperaba estabilidad ')
    .replace(/\. Observed /, '. Se observó ')
    .replace(/^Human review needed for /, 'Hace falta revisar ');
}
