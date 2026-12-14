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
  const sourceTabs = [...$('sourceMode').children];
  let required = false;
  const totals = series.map((rows) => {
    const verified = rows.filter((r) => r.score === 'ok').length;
    const unsupported = rows.filter((r) => r.score === 'part').length;
    return [verified + unsupported, verified, unsupported];
  });
  function compare() {
    const metrics = $('metrics');
    metrics.replaceChildren();
    const labels = [
      t('Correct values', 'Valores correctos'),
      t('Correct with evidence', 'Aciertos con respaldo'),
      t('Correct without evidence', 'Aciertos sin respaldo')
    ];
    labels.forEach((name, k) => {
      const row = add(metrics, 'div', '', 'metric');
      row.setAttribute('role', 'group');
      const count = (v) => v + t(' of ', ' de ') + size;
      row.setAttribute('aria-label', name + ', A ' + count(totals[0][k]) + ', B ' + count(totals[1][k]));
      totals.forEach((values, i) => {
        if (i) add(row, 'span', name, 'caption');
        const panel = add(row, 'div', '', 'measure ' + (i ? 'b' : 'a'));
        add(panel, 'strong', values[k], 'number');
        const meter = add(panel, 'span', '', 'meter');
        meter.setAttribute('aria-hidden', 'true');
        for (let j = 0; j < size; j++) add(meter, 'i', '', j < values[k] ? 'on' : '');
      });
    });
  }
  function inspect() {
    const ref = series[0][index],
      test = cases[ref.variant],
      expected = test.expect[ref.field];
    $('place').textContent = t('Field ', 'Campo ') + (index + 1) + t(' of ', ' de ') + size;
    $('pkg').textContent = test.change.Q;
    $('field').textContent =
      names(ref.field) + t(', round ', ', ronda ') + ref.round + t(' of 5', ' de 5');
    sourceTabs.forEach((tab, k) => tab.setAttribute('aria-pressed', String(k === Number(required))));
    const record = $('record');
    record.replaceChildren();
    series.forEach((rows, i) => {
      const row = rows[index];
      const section = add(record, 'div', '', 'evidence ' + (i ? 'b' : 'a'));
      add(section, 'b', i ? 'B' : 'A', 'tag');
      const content = add(section, 'div', '', 'body');
      const line = add(content, 'div', '', 'line');
      add(line, 'strong', row.value ?? '∅');
      add(line, 'span', state(row), row.score === 'ok' ? 'good' : 'bad');
      if (row.score === 'miss') add(content, 'p', t('Expected ', 'Valor esperado ') + expected.value);
      const ids = required ? expected.support : row.citations;
      if (!ids.length) add(content, 'p', '"citations": []', 'source');
      for (const id of ids) {
        const src = add(content, 'div', '', 'source');
        add(src, 'b', 'Ref. ' + id);
        add(src, 'span', test.change[id].split(' | ').slice(1).join(' → '));
      }
      if (required) {
        const supplied = ids.filter((id) => row.citations.includes(id)).length;
        const count = caseflipLanguage.count(supplied, ids.length, t('en', 'es'));
        const included = t(
          'Cited ' + count + ' required ' + (ids.length === 1 ? 'source.' : 'sources.'),
          (supplied === 1 ? 'Se citó ' : 'Se citaron ') +
            count +
            (ids.length === 1 ? ' fuente exigida.' : ' fuentes exigidas.')
        );
        add(content, 'p', included, 'coverage');
      }
      const details = add(content, 'details', '');
      const summary = add(details, 'summary', t('Recorded field', 'Campo original'));
      const label = i ? t('With instructions','Con instrucciones') : t('Table only','Solo tabla');
      summary.setAttribute('aria-label', summary.textContent + ', ' + label);
      add(details, 'pre', JSON.stringify({ value: row.value, citations: row.citations }, null, 2));
    });
  }
  sourceTabs.forEach(
    (tab, k) =>
      (tab.onclick = () => {
        required = !!k;
        inspect();
      })
  );
  const marks = series[0].map((row, i) => {
    const grid = $('grid');
    if (i % 10 === 0) add(grid, 'div', '', 'block');
    const cell = add(grid.lastElementChild, 'button', '');
    cell.addEventListener('click', () => {
      select(i);
      if ($('inspector').getBoundingClientRect().top < 0)
        $('inspector').scrollIntoView({ block: 'start' });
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
    document.querySelector('.manual').href = './index.html?lang=' + lang + '#case';
    document.querySelector('footer a:last-child').href =
      'https://github.com/ajbermejov/caseflip/issues/new?template=' + t('example.yml', 'ejemplo.yml');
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
    $('modelSmall').textContent = $('model').textContent;
    $('arms').setAttribute('aria-label', t('Show fields for', 'Ver campos de'));
    $('sourceMode').setAttribute('aria-label', t('Sources', 'Fuentes'));
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === arm)));
    const rows = series[arm];
    compare();
    document.querySelector('.map').classList.toggle('variant', arm === 1);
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
