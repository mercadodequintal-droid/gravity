// v0.57 · Backup com progresso, horário e conferência (aprovado em 04/12, item 39; prévia em
// docs/referencias/backup-previa-2026-12-04.jpg).
// 1) gera a cópia e anota quanto há de cada coisa; 2) abre a cópia (sem restaurar), confere se abre, conta de novo e
// compara, e calcula a "impressão digital" do conteúdo; 3) no Android salva em Downloads/Gravity e lê o arquivo gravado
// de volta para comparar a impressão digital; no iPhone/navegador abre o compartilhar (o app não sabe onde foi salvo).
// Cada tentativa fica em settings.backupLog (8 últimas). A nuvem (Conta Gravity) é conferida em js/cloud.js (verify).
(function () {
  'use strict';
  const { icon, esc, toast, sheet, closeSheet, sheetRefresh, Native } = UI;
  const S = () => Store.state, st = () => S().settings;
  const A = () => window.Android;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Impressão digital: tamanho + FNV-1a de 32 bits do texto inteiro.
  function fingerprint(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return text.length + ':' + (h >>> 0).toString(16); }
  const count = (o) => ({
    treinos: (o.sessions || []).filter((x) => !x.demo).length,
    planos: (o.plans || []).length,
    medidas: ((o.body || {}).entries || []).length,
    fotos: (o.photos || []).length,
  });
  const same = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
  const cap1 = (t) => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);
  const pad = (n) => String(n).padStart(2, '0');
  const hm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const ddmm = (t) => { const d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  const whenTxt = (t) => { const d = Math.floor((Store.today() - new Date(new Date(t).toDateString())) / 864e5); return (d <= 0 ? 'hoje, ' : d === 1 ? 'ontem, ' : '') + ddmm(t) + ' às ' + hm(t); };
  const mb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const fileName = (t) => { const d = new Date(t); return 'gravity-backup-' + Store.iso(d) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json'; };
  const log = () => { if (!Array.isArray(st().backupLog)) st().backupLog = []; return st().backupLog; };
  function record(e) { const L = log(); L.unshift(e); st().backupLog = L.slice(0, 8); if (e.ok) { st().lastBackup = e.t; st().lastBackupWhere = e.where; st().backupSnooze = null; } Store.save(true); }

  // ---------- passo a passo ----------
  let run = null; // { step, steps, result }
  const STEPS = () => [['junta', 'Juntando treinos, planos, medidas' + (st().backupPhotos ? ' e fotos' : '')], ['confere', 'Conferindo a cópia (abrindo e contando tudo)'], ['salva', A() && A().saveBackup ? 'Salvando em Downloads/Gravity' : 'Abrindo o compartilhar'], ['pronto', 'Pronto']];
  function progressHTML() {
    const L = STEPS(), i = run.step;
    return `<h3>Fazendo backup…</h3><div class="desc">Não feche o app. Leva poucos segundos.</div><div class="bk-steps">${L.map(([, t], k) => `<div class="${k < i ? 'ok' : k === i ? 'now' : 'wait'}"><i>${k < i ? icon('check', 'sm') : ''}</i>${t}</div>`).join('')}</div><div class="bk-bar"><i style="width:${Math.round((i / (L.length - 1)) * 100)}%"></i></div>`;
  }
  function resultHTML(r) {
    if (!r.ok) return `<div class="bk-c"><div class="bk-big bad">!</div><h3>O backup não foi concluído</h3><p>${esc(cap1(r.err))}. Seus dados continuam no app.</p></div><div class="desc" style="text-align:center">Tente de novo${A() && A().saveBackup ? ' ou mande a cópia por outro lugar (Drive, WhatsApp, e-mail)' : ''}.</div>
      <div class="fs-btns" style="margin-top:16px">${A() && A().saveBackup ? '<button class="btn ghost" data-a="other">Outro lugar</button>' : '<button class="btn ghost" data-a="close">Fechar</button>'}<button class="btn lime" data-a="again">Tentar de novo</button></div>`;
    const n = r.n;
    return `<div class="bk-c"><div class="bk-big">${icon('check')}</div><h3>${r.where === 'enviado' ? 'Cópia pronta às ' : 'Backup feito às '}${hm(r.t)}</h3><p>${r.where === 'enviado' ? 'A cópia foi conferida. Escolha onde salvar no compartilhar que abriu.' : 'A cópia foi conferida e está igual aos seus dados.'}</p></div>
      <div class="bk-tab"><div><b>${n.treinos}</b><small>treinos</small></div><div><b>${n.planos}</b><small>planos</small></div><div><b>${n.medidas}</b><small>medidas</small></div><div><b>${n.fotos}</b><small>${st().backupPhotos ? 'fotos' : 'fotos (fora)'}</small></div></div>
      <div class="bk-path">${r.where === 'enviado' ? esc(r.file) : esc(r.where + '/' + r.file)} · ${mb(r.size)}</div>
      <div class="fs-btns" style="margin-top:16px">${r.where !== 'enviado' ? '<button class="btn ghost" data-a="other">Enviar também</button>' : ''}<button class="btn lime" data-a="close">Fechar</button></div>`;
  }
  async function start(done) {
    run = { step: 0 };
    const t0 = Date.now(), file = fileName(t0);
    const finish = (r) => { record({ t: r.t || Date.now(), ok: r.ok, where: r.where || '', file: r.file || file, n: r.n || null, size: r.size || 0, err: r.err || '' }); run.result = r; sheetRefresh(); done && done(); };
    sheet({
      render: () => (run.result ? resultHTML(run.result) : progressHTML()),
      actions: {
        close: closeSheet,
        again: () => { closeSheet(); setTimeout(() => start(done), 320); },
        other: () => { Native.share('Backup Gravity', run.text || Store.exportBackup(true), file); },
      },
    });
    try {
      await wait(250);
      // 1) junta
      const text = Store.exportBackup(true), want = count(Object.assign({}, S(), { photos: st().backupPhotos ? Store.photos() : [] }));
      run.text = text; run.step = 1; sheetRefresh(); await wait(350);
      // 2) confere a cópia
      let back; try { back = JSON.parse(text); } catch (e) { return finish({ ok: false, err: 'A cópia gerada não abriu (arquivo incompleto)' }); }
      const got = count(back);
      if (!same(want, got)) return finish({ ok: false, err: `A cópia não bateu com o app (${got.treinos} de ${want.treinos} treinos)` });
      const fp = fingerprint(text);
      run.step = 2; sheetRefresh(); await wait(350);
      // 3) salva e confere o que foi gravado
      const and = A();
      if (and && and.saveBackup) {
        const where = and.saveBackup(file, text);
        if (!where || String(where).startsWith('ERRO')) return finish({ ok: false, err: where ? String(where).slice(5) : 'Não deu para salvar o arquivo no celular', n: got, size: text.length });
        if (and.readBackup) {
          const disk = and.readBackup();
          if (String(disk).startsWith('ERRO')) return finish({ ok: false, err: String(disk).slice(5), n: got, size: text.length });
          if (fingerprint(disk) !== fp) return finish({ ok: false, err: 'O arquivo gravado ficou diferente da cópia conferida', n: got, size: text.length });
        }
        run.step = 3; sheetRefresh(); await wait(250);
        return finish({ ok: true, t: Date.now(), where, file, n: got, size: text.length, fp });
      }
      run.step = 3; sheetRefresh(); await wait(200);
      finish({ ok: true, t: Date.now(), where: 'enviado', file, n: got, size: text.length, fp });
      Native.share('Backup Gravity', text, file);
    } catch (e) {
      finish({ ok: false, err: 'Erro inesperado: ' + ((e && e.message) || 'desconhecido') });
    }
  }

  // ---------- cartão de Configurações › Seus dados ----------
  function cardHTML() {
    const L = log(), last = L.find((x) => x.ok), t = st().lastBackup, fresh = t && Date.now() - t < 7 * 864e5, failed = L[0] && !L[0].ok;
    const c = window.Cloud && Cloud.state ? Cloud.state() : {}, ck = c.cloudCheck;
    const cloud = c.uid && c.on ? `<div class="bk-cloud"><span>${icon(ck && !ck.ok ? 'alert' : 'upload', 'sm')}</span><div class="grow">${ck ? (ck.ok ? 'Na nuvem: <b>conferido ' + whenTxt(ck.t) + '</b>' : 'Na nuvem: <b class="bad">não conferido</b> · ' + esc(ck.err || '')) : c.lastSync ? 'Na nuvem: sincronizado ' + whenTxt(c.lastSync) : 'Na nuvem: ainda não sincronizado'}</div><button class="link" data-a="bkSync">Sincronizar agora</button></div>` : '';
    return `<div class="card bk-card"><div class="bk-h"><span class="bk-ok ${failed ? 'bad' : fresh ? '' : 'warn'}">${icon(failed ? 'alert' : fresh ? 'check' : 'clock')}</span><div class="grow"><b>${failed ? 'O último backup falhou' : t ? (fresh ? 'Backup em dia' : 'Backup atrasado') : 'Sem backup ainda'}</b><small>${failed ? (t ? 'Último que deu certo: ' + whenTxt(t) : 'Toque abaixo para tentar de novo') : t ? 'Último: ' + whenTxt(t) : 'Salve uma cópia dos seus treinos'}</small></div></div>
      ${last && last.n ? `<div class="bk-meta">Conferido: <b>${last.n.treinos} treinos</b>, ${last.n.planos} ${last.n.planos === 1 ? 'plano' : 'planos'}, ${last.n.medidas} medidas${last.n.fotos ? ' e ' + last.n.fotos + ' fotos' : ''} · ${mb(last.size)}<br>${last.where === 'enviado' ? 'Enviado pelo compartilhar' : 'Salvo em <b>' + esc(last.where) + '</b>'}</div>` : ''}
      <button class="btn lime block" data-a="bkRun">${icon('download', 'sm')}Fazer backup agora</button>
      ${L.length ? `<div class="bk-hist">${L.slice(0, 3).map((x) => `<div><span>${ddmm(x.t)} · ${hm(x.t)}</span><b>${x.ok ? (x.where === 'enviado' ? 'Enviado' : esc(x.where || 'Arquivo')) : 'Falhou'}</b><em class="${x.ok ? '' : 'bad'}">${x.ok ? icon('check', 'sm') + ' conferido' : esc(cap1(x.err))}</em></div>`).join('')}</div>` : ''}${cloud}</div>`;
  }
  async function syncNow(done) {
    if (!window.Cloud || !Cloud.syncNow) return;
    toast('Sincronizando e conferindo…');
    const r = await Cloud.syncNow();
    toast(r.ok ? 'Na nuvem: conferido às ' + hm(Date.now()) : 'Nuvem: ' + r.err);
    done && done();
  }

  window.Backup = { start, cardHTML, syncNow, fingerprint, count };
})();
