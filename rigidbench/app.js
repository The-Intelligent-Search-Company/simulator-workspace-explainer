/* Local-only interactions. No analytics or third-party JavaScript. */
'use strict';
// Initialize navigation before video enhancements so cases remain independently usable.
const caseTabs = [...document.querySelectorAll('.case-tabs [role="tab"]')];
const selectCase = (selected, focus = false) => {
  const outgoing = document.querySelector('.example:not([hidden]) video');
  for (const tab of caseTabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if (focus) selected.focus();
  // Pause only after navigation has completed; media errors must not block tabs.
  if (outgoing && outgoing.closest('article').hidden) {
    try { outgoing.pause(); } catch { /* The selected case remains accessible. */ }
  }
};
caseTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectCase(tab));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % caseTabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + caseTabs.length) % caseTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = caseTabs.length - 1;
    else return;
    event.preventDefault();
    selectCase(caseTabs[next], true);
  });
});

const allPlayers = [...document.querySelectorAll('.player')];
for (const player of allPlayers) {
  const video = player.querySelector('video');
  const canvas = player.querySelector('.video-canvas');
  const play = player.querySelector('.play');
  const scrub = player.querySelector('.scrub');
  const frame = player.querySelector('.frame');
  video.controls = false;
  player.querySelector('.playback').hidden = false;
  let scrubActive = false;
  const update = () => {
    const n = Math.min(48, Math.floor(video.currentTime * 24 + 0.001));
    frame.textContent = `${String(n + 1).padStart(2, '0')} / 49`;
    if (!scrubActive) scrub.value = n;
    scrub.setAttribute('aria-valuetext', `Frame ${n + 1} of 49`);
    play.textContent = video.paused ? '▶ Play' : 'Ⅱ Pause';
    play.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} ${player.closest('article').querySelector('h3').textContent}`);
  };
  play.addEventListener('click', async () => {
    if (video.paused) {
      for (const p of allPlayers) if (p !== player) p.querySelector('video').pause();
      try { await video.play(); } catch { play.textContent = 'Retry play'; }
    } else video.pause();
    update();
  });
  for (const name of ['timeupdate','play','pause','seeked','loadedmetadata']) video.addEventListener(name, update);
  scrub.addEventListener('input', () => {scrubActive=true;video.pause();video.currentTime=Number(scrub.value)/24;update();});
  scrub.addEventListener('change', () => {scrubActive=false;update();});
  for (const button of player.querySelectorAll('[data-view]')) {
    if (button.tagName !== 'BUTTON') continue;
    button.addEventListener('click', () => {
      canvas.dataset.view = button.dataset.view;
      for (const b of player.querySelectorAll('button[data-view]')) b.setAttribute('aria-pressed',String(b===button));
    });
  }
  player.querySelector('.fullscreen').addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (player.requestFullscreen) await player.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  // On narrow screens, show the recurrent workspace at a readable size; the triptych remains one tap away.
  if (window.matchMedia('(max-width:520px)').matches) player.querySelector('button[data-view=recurrent]').click();
}

const select = document.querySelector('#task-select');
const comparisonSelect = document.querySelector('#comparison-select');
const tableContainer = document.querySelector('#metrics-table');
const keys = ['N_native','F_finetuned','S_single','R_recurrent'];
const names = {N_native:'native',F_finetuned:'fine-tuned',S_single:'single',R_recurrent:'recurrent'};
const fmt = n => n.toFixed(Math.abs(n) >= .01 ? 4 : 6);
const percent = n => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
const relative = (value,base,direction) => (value-base)/Math.abs(base)*100*(direction==='higher'?1:-1);
let dataPromise;
const renderMetrics = async () => {
  dataPromise ||= fetch('data/results.json?v=final-v2-four-arms-20261130').then(r => {if(!r.ok)throw new Error('Data unavailable');return r.json();});
  try {
    const data = await dataPromise;
    const metrics = select.value==='all' ? data.metrics : data.per_task[select.value];
    const selected = comparisonSelect.value;
    const baselines = keys.filter(k=>k!==selected);
    tableContainer.querySelectorAll('.comparison-heading').forEach((th,i)=>{
      th.textContent=`${selected==='R_recurrent'?'R':'S'} vs ${names[baselines[i]]}`;
    });
    const body = tableContainer.querySelector('tbody');
    body.replaceChildren();
    for (const [metric,m] of Object.entries(metrics)) {
      const row = document.createElement('tr');
      const th = document.createElement('th');th.scope='row';
      const label = document.createElement('span');label.textContent=`${metric} ${m.direction==='higher'?'↑':'↓'}`;
      const small = document.createElement('small');small.textContent=data.metric_labels[metric];
      th.append(label,small);row.append(th);
      const add = (text,cls='') => {const td=document.createElement('td');td.textContent=text;td.className=cls;row.append(td);};
      add(m.n);
      const values=keys.map(k=>m.means[k]);const best=(m.direction==='higher'?Math.max:Math.min)(...values);
      values.forEach(v=>add(fmt(v),v===best?'best':''));
      for(const baseline of baselines){const p=relative(m.means[selected],m.means[baseline],m.direction);add(percent(p),p>0?'positive':p<0?'negative':'');}
      body.append(row);
    }
    tableContainer.querySelector('caption').textContent=`Matched means · ${select.options[select.selectedIndex].text} · improvements for ${names[selected]} workspace`;
    select.setCustomValidity('');
  } catch { dataPromise=undefined;select.setCustomValidity('Could not load task data. Reload the page to retry.');select.reportValidity(); }
};
select.addEventListener('change',renderMetrics);
comparisonSelect.addEventListener('change',renderMetrics);
