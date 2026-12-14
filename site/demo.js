(() => {
  const $ = (id) => document.getElementById(id);
  const { series, cases, model } = JSON.parse($('sample').textContent);
  let es = caseflipLanguage.initial('') === 'es';
  const t = (en, spanish) => (es ? spanish : en);
  const labels = [...document.querySelectorAll('[data-es]')].map((e) => [e, e.textContent]);
  const tabs = [...$('arms').children];
  const size = series[0].length;
  let arm = 0;
  let index = series[0].findIndex((x) => x.variant === 'v4' && x.round === 1 && x.field === 'version');
  const names = (key) =>
    key === 'version'
      ? t('Installed version', 'Versión instalada')
      : t('Requested range', 'Rango solicitado');
  const state = (row) =>
    row.score === 'ok'
      ? t('Verified', 'Verificado')
      : row.score === 'miss'
        ? t('Incorrect value', 'Dato incorrecto')
        : row.citations.length
          ? t('Wrong sources', 'Citas equivocadas')
          : t('Missing sources', 'Faltan citas');
  function add(parent, tag, content, cls = '') {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = content;
    parent.append(n);
    return n;
  }
  function inspect() {
    const row = series[arm][index],
      test = cases[row.variant],
      expected = test.expect[row.field];
    $('place').textContent = t('Field ', 'Campo ') + (index + 1) + t(' of ', ' de ') + size;
    const record = $('record');
    record.replaceChildren();
    add(record, 'h2', test.change.Q);
    add(
      record,
      'p',
      names(row.field) + t(', round ', ', ronda ') + row.round + t(' of 5', ' de 5'),
      'context'
    );
    const line = add(record, 'div', '', 'line');
    add(line, 'strong', row.value ?? '∅');
    add(line, 'span', state(row), row.score === 'ok' ? 'good' : 'bad');
    if (row.score === 'miss') add(record, 'p', t('Expected ', 'Valor esperado ') + expected.value);
    const list = (label, ids, cls) => {
      add(record, 'h3', label);
      if (!ids.length) add(record, 'p', t('No citations supplied.', 'Sin citas en la respuesta.'));
      for (const id of ids) {
        const src = add(record, 'div', '', 'source ' + cls);
        add(src, 'b', id);
        add(src, 'span', test.change[id].split(' | ').slice(1).join(' → '));
      }
    };
    const exact = [...row.citations].sort().join() === [...expected.support].sort().join();
    if (exact) list(t('Cited and required', 'Citadas y requeridas'), row.citations, 'good');
    else {
      list(t('Sources cited', 'Fuentes citadas'), row.citations, 'bad');
      list(t('Required sources', 'Fuentes requeridas'), expected.support, 'good');
    }
    const details = add(record, 'details', '');
    add(details, 'summary', t('Recorded field', 'Campo original'));
    add(details, 'pre', JSON.stringify({ value: row.value, citations: row.citations }, null, 2));
  }
  const marks = series[0].map((row, i) => {
    const grid = $('grid');
    if (i % 10 === 0) add(grid, 'div', '', 'block');
    const cell = add(grid.lastElementChild, 'button', '');
    cell.addEventListener('click', () => {
      select(i);
      if (matchMedia('(max-width: 820px)').matches) grid.scrollIntoView({ block: 'start' });
    });
    cell.addEventListener('keydown', (e) => {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
      if (!delta) return;
      e.preventDefault();
      select(index + delta);
      marks[index].focus();
    });
    return cell;
  });
  function select(i) {
    index = (i + size) % size;
    marks.forEach((b, j) => {
      b.tabIndex = index === j ? 0 : -1;
      b.setAttribute('aria-pressed', String(j === index));
    });
    inspect();
  }
  function render() {
    const lang = t('en', 'es');
    document.documentElement.lang = lang;
    document.querySelectorAll('.brand, .links a').forEach((link) => {
      if (location.protocol === 'file:' && !link.pathname.endsWith('index.html'))
        link.pathname += 'index.html';
      link.search = '?lang=' + lang;
    });
    document.querySelector('.manual').href =
      'https://github.com/ajbermejov/caseflip/blob/main/docs/' + t('cases.md', 'es.md');
    document.title = t(
      'Caseflip — Do the sources support the answer?',
      'Caseflip — ¿Las citas respaldan la respuesta?'
    );
    $('lang').textContent = t('ES', 'EN');
    $('lang').lang = t('es', 'en');
    $('lang').setAttribute('aria-label', t('Español', 'English'));
    $('prev').setAttribute('aria-label', t('Previous field', 'Campo anterior'));
    $('next').setAttribute('aria-label', t('Next field', 'Campo siguiente'));
    $('grid').setAttribute('aria-label', t('Recorded fields', 'Campos registrados'));
    labels.forEach(([e, en]) => {
      e.textContent = t(en, e.dataset.es);
    });
    $('model').textContent = model.replace(' Instruct', '');
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === arm)));
    const rows = series[arm];
    $('correct').textContent = rows.filter((x) => ['part', 'ok'].includes(x.score)).length;
    $('supported').textContent = rows.filter((x) => x.score === 'ok').length;
    marks.forEach((m, i) => {
      const r = rows[i];
      m.className = r.score;
      m.title = [
        cases[r.variant].change.Q,
        names(r.field),
        t('Round ', 'Ronda ') + r.round,
        state(r)
      ].join(', ');
      m.setAttribute('aria-label', m.title);
    });
    select(index);
  }
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        arm = i;
        render();
      })
  );
  $('next').onclick = () => select(index + 1);
  $('prev').onclick = () => select(index - 1);
  $('lang').onclick = () => {
    es = !es;
    render();
    caseflipLanguage.select(t('en', 'es'));
  };
  render();
})();
