/**
 * The page's own half of T-021's freeze measurement.
 *
 * This file is not a module the engine imports: `t021-freeze-page.mjs` inlines it, verbatim, into the generated page
 * after the engine and the harness, so the page has no imports and opens from a phone's file manager with no server.
 * `BUILD` is prepended by that build: the commit the page was built from, the hash of the engine source it carries,
 * and the state shape each case prepares.
 *
 * What it does, in the owner's order of conditions: it runs the four cases (432 and 4,000 cells, one nation and two),
 * it draws and decides in the same frame, it records the longest gap between frames beside the decision's time and the
 * drawing's time, it records the touch, the drag and the pinch he makes during a live run, it puts every number on the
 * page, and it writes a report he can copy or save. Nothing is offloaded: no second thread, no cached drawing, no
 * shortcut that would make the page look faster than the game.
 */

const mapEl = document.getElementById('map');
const statusEl = document.getElementById('status');
const outEl = document.getElementById('out');
const reportEl = document.getElementById('report');
const failures = [];
const results = [];
const lives = [];
let lastControls = [];
let busy = false;

const now = () => performance.now();

/**
 * The next frame's start, or a recorded failure.
 *
 * A page that never paints (an unusual file:// host, a backgrounded tab) would otherwise hang here forever and look
 * like a slow game. The timeout records that the frame clock never came, which is a fact about the run and not
 * something to work around: the owner asked for a failed local run to be written down, not repaired.
 */
function frame() {
  // The limit follows the frames this run has actually seen: three times the longest gap so far, and never under four
  // seconds. A phone drawing 4,000 cells can spend a second on one frame without anything being wrong, and a fixed
  // timeout would write that down as a failure. A frame clock that has genuinely stopped still ends the wait.
  const limit = Math.max(4000, recentGap * 3);
  return new Promise((done) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      failures.push(`requestAnimationFrame did not fire within ${Math.round(limit)} ms`);
      done();
    }, limit);
    requestAnimationFrame(() => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done();
    });
  });
}

/* ---- the page's view of the map: the drawing, and the finger's transform over it ---- */
const view = { x: 0, y: 0, scale: 1 };
const pointers = new Map();
let dragFrom = null;
let pinchFrom = null;
const touch = { moves: 0, presses: 0, hits: 0, lags: [], worstLag: 0 };

function applyView() {
  mapEl.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
}

/** One full draw of one state at the window's own size, through the page's own screen call. */
function drawInto(state) {
  const drawn = demoScreen({ state, viewport: viewportOf(window) });
  mapEl.innerHTML = drawn.svg;
  lastControls = drawn.controls;
}

/**
 * Where a finger is, in the drawing's own coordinates.
 *
 * The drawing fills the window at scale 1 with its own origin at the window's origin, and the finger's transform is a
 * translate and a scale about that origin, so undoing it is the division below. The controls the last drawing carried
 * are then tested with the engine's own `hitTest`, so a press probe answers about the drawing that is on screen.
 */
function pressPoint(event) {
  return {
    x: (event.clientX - view.x) / view.scale,
    y: (event.clientY - view.y) / view.scale,
  };
}

/**
 * The lag the finger feels: from the moment the touch happened to the moment a frame began to show it.
 *
 * The browser stamps the event when it happened, so a handler that runs late - because the thread was deciding - still
 * carries the true touch time. Every stamp is cleared at the next frame's start, which is the first moment the page
 * could have drawn the finger's position.
 */
const pendingLags = [];

function distanceBetween(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

mapEl.addEventListener('pointerdown', (event) => {
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  touch.presses += 1;
  pendingLags.push(event.timeStamp);
  if (pointers.size === 1) dragFrom = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  if (pointers.size === 2) {
    const [first, second] = [...pointers.values()];
    pinchFrom = { distance: distanceBetween(first, second), scale: view.scale };
  }
  if (hitTest(lastControls, pressPoint(event))) touch.hits += 1;
});

mapEl.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  touch.moves += 1;
  pendingLags.push(event.timeStamp);
  if (pointers.size >= 2 && pinchFrom) {
    const [first, second] = [...pointers.values()];
    const span = distanceBetween(first, second);
    if (pinchFrom.distance > 0) {
      view.scale = Math.min(6, Math.max(0.4, (pinchFrom.scale * span) / pinchFrom.distance));
      applyView();
    }
    return;
  }
  if (dragFrom && event.pointerId === dragFrom.pointerId) {
    view.x += event.clientX - dragFrom.x;
    view.y += event.clientY - dragFrom.y;
    dragFrom = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    applyView();
  }
});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  if (dragFrom && dragFrom.pointerId === event.pointerId) dragFrom = null;
  if (pointers.size < 2) pinchFrom = null;
  if (pointers.size === 1) {
    const [remaining] = [...pointers.entries()];
    dragFrom = { pointerId: remaining[0], x: remaining[1].x, y: remaining[1].y };
  }
}
mapEl.addEventListener('pointerup', releasePointer);
mapEl.addEventListener('pointercancel', releasePointer);

function flushLags(at) {
  while (pendingLags.length > 0) {
    const lag = Math.max(0, at - pendingLags.shift());
    touch.lags.push(lag);
    if (lag > touch.worstLag) touch.worstLag = lag;
  }
}

/* ---- the idle clock: it keeps the lag accounting alive between runs and draws nothing ---- */
let recentGap = 0;
let lastStamp = null;
function idleClock() {
  requestAnimationFrame((stamp) => {
    const at = Number.isFinite(stamp) ? stamp : now();
    if (lastStamp !== null) recentGap = Math.max(recentGap, at - lastStamp);
    lastStamp = at;
    flushLags(at);
    idleClock();
  });
}

/* ---- the measured cases ---- */
const engine = { createState, decide, step };

async function measure(config) {
  const heavy = config.width * config.height >= 4000;
  statusEl.textContent = heavy
    ? `جاري القياس: ${config.label} - الحالة دي تقيلة، الصفحة هتبقى واقفة أثناء الحساب وممكن تاخد دقيقة`
    : `جاري القياس: ${config.label}`;
  await frame();
  await frame();
  try {
    // The number of cycles is the case's own (`CASES[].cycles`): three on the 432-cell map, two on the 4,000-cell one,
    // because a decision there costs seconds and the second cycle is already the state the first decision produced.
    const row = await runCase({
      config,
      engine,
      frame,
      now,
      draw: drawInto,
    });
    row.device = {
      viewport: viewportOf(window),
      devicePixelRatio: window.devicePixelRatio,
    };
    results.push(row);
    render();
    return row;
  } catch (error) {
    failures.push(`${config.id}: ${error && error.message ? error.message : String(error)}`);
    render();
    return null;
  }
}

/** The live run: the same loop, for as long as he keeps touching it, at the size he picked. */
async function live(config, seconds = 15) {
  statusEl.textContent = `التفاعل: ${config.label} - المس الشاشة، حرّك، كبّر، لمدة ${seconds} ثانية`;
  const { state: prepared } = prepState(createState, config);
  let state = prepared;
  const before = { moves: touch.moves, presses: touch.presses, hits: touch.hits, worstLag: touch.worstLag };
  const gaps = [];
  const decisions = [];
  const draws = [];
  let previous = null;
  const began = now();
  busy = true;
  try {
    while (now() - began < seconds * 1000) {
      await frame();
      const at = now();
      flushLags(at);
      if (previous !== null) gaps.push(at - previous);
      previous = at;
      const drew = now();
      drawInto(state);
      draws.push(now() - drew);
      const decided = now();
      const first = decide(state, 'p1', SEED, []);
      const second = config.nations > 1 ? decide(state, 'p2', SEED, first) : [];
      decisions.push(now() - decided);
      state = step({ state, commands: [...first, ...second] }).state;
    }
    lives.push({
      id: config.id,
      label: config.label,
      seconds,
      gap: stats(gaps),
      decision: stats(decisions),
      draw: stats(draws),
      touch: {
        moves: touch.moves - before.moves,
        presses: touch.presses - before.presses,
        hits: touch.hits - before.hits,
        lag: stats(touch.lags.slice(-400)),
        worstLag: round(touch.worstLag - before.worstLag),
      },
    });
  } catch (error) {
    failures.push(`live ${config.id}: ${error && error.message ? error.message : String(error)}`);
  } finally {
    busy = false;
    render();
    statusEl.textContent = 'خلص. النتائج تحت.';
  }
}

/* ---- what the page shows ---- */
const cell = (value) => (Number.isFinite(value) ? String(value) : '-');

function render() {
  // Six columns on purpose: the page is read on a phone, and the row that matters is the first two numbers. The rest
  // of each case - the baseline frame gap, the apply time, the per-cycle growth - is in the report below and in the
  // per-cycle table.
  const rows = results.map((row) => `<tr>
    <td>${row.label}</td>
    <td class="worst">${cell(row.gap.ai.max)}</td>
    <td>${cell(row.decision.p1.median)}${row.nations > 1 ? ` / ${cell(row.decision.p2.median)}` : ''}</td>
    <td>${cell(row.decision.total.max)}</td>
    <td>${cell(row.draw.ai.median)}</td>
    <td>${cell(row.commands.accepted)}/${cell(row.commands.offered)}</td>
  </tr>`).join('');
  const liveRows = lives.map((run) => `<tr>
    <td>${run.label}</td>
    <td class="worst">${cell(run.gap.max)}</td>
    <td>${cell(run.decision.median)}</td>
    <td>${cell(run.draw.median)}</td>
    <td>${cell(run.touch.presses)} / ${cell(run.touch.moves)}</td>
    <td class="worst">${cell(run.touch.lag.max)}</td>
    <td>${cell(run.touch.hits)}</td>
  </tr>`).join('');
  const cycleRows = results.map((row) => row.cycles.map((entry, index) => `<tr>
    <td>${index === 0 ? row.label : ''}</td>
    <td>${cell(entry.cycle)}</td>
    <td>${cell(entry.owned)}</td>
    <td class="worst">${cell(entry.p1)}</td>
    <td>${row.nations > 1 ? cell(entry.p2) : '-'}</td>
    <td>${cell(entry.total)}</td>
    <td>${cell(entry.orders)}</td>
    <td>${cell(entry.accepted)}</td>
    <td>${cell(entry.step)}</td>
  </tr>`).join('')).join('');
  outEl.innerHTML = `
    <table>
      <thead><tr>
        <th>الحالة</th><th>أطول فجوة</th><th>قرار أمة/أمتين</th>
        <th>أسوأ قرارين</th><th>رسم مع الحساب</th><th>مقبول/مقدم</th>
      </tr></thead>
      <tbody>${rows || '<tr><td colspan="6">لسه مفيش قياس.</td></tr>'}</tbody>
    </table>
    <table>
      <thead><tr>
        <th>تفاعل</th><th>أطول فجوة</th><th>قرار</th><th>رسم</th>
        <th>لمسات/تحريك</th><th>أسوأ تأخير للمس</th><th>لمسات على أزرار</th>
      </tr></thead>
      <tbody>${liveRows || '<tr><td colspan="7">لسه مفيش اختبار تفاعل.</td></tr>'}</tbody>
    </table>
    <table>
      <thead><tr>
        <th>الحالة</th><th>الدورة</th><th>خلايا مملوكة بعدها</th><th>قرار p1</th><th>قرار p2</th>
        <th>القرارين</th><th>أوامر</th><th>مقبول</th><th>تنفيذ</th>
      </tr></thead>
      <tbody>${cycleRows || '<tr><td colspan="9">لسه مفيش دورات.</td></tr>'}</tbody>
    </table>
    <p class="note">كل الأرقام بالمللي ثانية، على الخيط الرئيسي، بدون Worker وبدون تحسين. الكوميت ${BUILD.commit}.</p>
    <p class="note">الدورة 1 بتقيس الحالة زي ما المقعد بجهزها. الدورة اللي بعدها بتقيس الحالة اللي قرار الدورة اللي قبلها عملها، فالنمو بين الدورات هو اللي بيحصل في اللعب الحقيقي.</p>`;
}

function device() {
  const nav = window.navigator || {};
  return {
    userAgent: String(nav.userAgent || ''),
    cores: nav.hardwareConcurrency || null,
    memory: nav.deviceMemory || null,
    screen: { width: window.screen ? window.screen.width : null, height: window.screen ? window.screen.height : null },
    viewport: viewportOf(window),
    pixelRatio: window.devicePixelRatio,
    protocol: window.location.protocol,
    href: String(window.location.href),
    at: new Date().toISOString(),
  };
}

function reportText() {
  const lines = [];
  lines.push('T-021: قياس تجميد الواجهة على الهاتف');
  lines.push('');
  lines.push(`الكوميت: ${BUILD.commit}`);
  lines.push(`بصمة كود المحرك في الصفحة: ${BUILD.engineSha}`);
  lines.push(`اتبنيت: ${BUILD.builtAt}`);
  lines.push(`الجهاز: ${device().userAgent}`);
  lines.push(`الشاشة: ${device().screen.width}x${device().screen.height}، نافذة ${device().viewport.width}x${device().viewport.height}، نسبة ${device().pixelRatio}`);
  lines.push(`أنوية: ${device().cores}، بروتوكول: ${device().protocol}`);
  lines.push(`المسار: ${device().href}`);
  lines.push(`وقت التشغيل: ${device().at}`);
  lines.push('');
  lines.push('مصدر كل رقم: هذه الصفحة، هذا الجهاز، تشغيل مباشر على الخيط الرئيسي، بدون Worker.');
  lines.push(`البذرة ${SEED}، الميزانية ${BUDGET}، 28% من الأرض لكل أمة، نفس تجهيز المقعد.`);
  lines.push('الدورة 1 على الحالة زي ما المقعد بجهزها، والدورات اللي بعدها على الحالة اللي قرار الدورة اللي قبلها عملها.');
  lines.push('');
  for (const row of results) {
    lines.push(`${row.label}`);
    lines.push(`  خلايا: ${row.shape.tiles}، أرض: ${row.shape.land}، مملوك: p1 ${row.shape.claimed.p1}${row.nations > 1 ? `، p2 ${row.shape.claimed.p2}` : ''}`);
    lines.push(`  أطول فجوة بين إطارين أثناء الحساب: ${row.gap.ai.max} (متوسط ${row.gap.ai.median}، 95% ${row.gap.ai.p95}، ${row.gap.ai.n} إطار)`);
    lines.push(`  فجوة الرسم وحده: ${row.gap.drawOnly.median} (أسوأ ${row.gap.drawOnly.max}، ${row.gap.drawOnly.n} إطار)`);
    lines.push(`  قرار p1: ${row.decision.p1.median} (أسوأ ${row.decision.p1.max})`);
    if (row.nations > 1) lines.push(`  قرار p2: ${row.decision.p2.median} (أسوأ ${row.decision.p2.max})`);
    lines.push(`  القرارين معًا: ${row.decision.total.median} (أسوأ ${row.decision.total.max})`);
    lines.push(`  الرسم أثناء الحساب: متوسط ${row.draw.ai.median}، أسوأ ${row.draw.ai.max}`);
    lines.push(`  تنفيذ الأوامر: ${row.apply.median} (أسوأ ${row.apply.max})`);
    lines.push(`  أوامر: ${row.commands.accepted} مقبول من ${row.commands.offered}`);
    for (const entry of row.cycles) {
      lines.push(`  دورة ${entry.cycle}: مملوك بعدها ${entry.owned}، قرار p1 ${entry.p1}${row.nations > 1 ? `، قرار p2 ${entry.p2}` : ''}، القرارين ${entry.total}، أوامر ${entry.orders} (${entry.accepted} مقبول)، تنفيذ ${entry.step}`);
    }
    lines.push('');
  }
  for (const run of lives) {
    lines.push(`تفاعل ${run.label} لمدة ${run.seconds} ثانية`);
    lines.push(`  أطول فجوة: ${run.gap.max} (متوسط ${run.gap.median})`);
    lines.push(`  قرار: ${run.decision.median}، رسم: ${run.draw.median}`);
    lines.push(`  لمسات ${run.touch.presses}، تحريك ${run.touch.moves}، على أزرار ${run.touch.hits}`);
    lines.push(`  تأخير اللمس: متوسط ${run.touch.lag.median}، أسوأ ${run.touch.lag.max}`);
    lines.push('');
  }
  if (failures.length > 0) {
    lines.push('أخطاء مسجلة كما هي:');
    for (const failure of failures) lines.push(`  ${failure}`);
    lines.push('');
  }
  lines.push('مفيش سقف فجوة محدد هنا. ده قياس، والقرار بعده.');
  return lines.join('\n');
}

function saveReport() {
  const text = reportText();
  reportEl.value = text;
  try {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `t021-freeze-${BUILD.commit}.txt`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    statusEl.textContent = 'طلبت الحفظ. لو مفيش ملف في التنزيلات، انسخ النص من الصندوق.';
  } catch (error) {
    statusEl.textContent = `الحفظ فشل: ${error.message}. انسخ النص من الصندوق.`;
  }
}

async function copyReport() {
  const text = reportText();
  reportEl.value = text;
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = 'التقرير اتنسخ. ابعتهولي زي ما هو.';
  } catch (error) {
    reportEl.focus();
    reportEl.select();
    statusEl.textContent = 'النسخ التلقائي مرفوض. النص محدد، انسخه من الصندوق.';
  }
}

/* ---- the buttons ---- */
document.addEventListener('click', async (event) => {
  const button = event.target && event.target.closest ? event.target.closest('button') : null;
  if (!button || busy) return;
  const wanted = button.getAttribute('data-case');
  const liveId = button.getAttribute('data-live');
  const act = button.getAttribute('data-act');
  if (wanted) {
    const config = CASES.find((entry) => entry.id === wanted);
    if (config) { busy = true; await measure(config); busy = false; statusEl.textContent = 'خلصت الحالة.'; }
    return;
  }
  if (button.getAttribute('data-run') === 'all') {
    busy = true;
    for (const config of CASES) {
      await measure(config);
    }
    busy = false;
    statusEl.textContent = 'خلصت الأربع حالات.';
    return;
  }
  if (liveId) {
    const config = CASES.find((entry) => entry.id === liveId);
    if (config) await live(config);
    return;
  }
  if (act === 'report') saveReport();
  if (act === 'copy') await copyReport();
});

window.addEventListener('error', (event) => {
  failures.push(`page error: ${event.message}`);
});

idleClock();
drawInto(prepState(createState, CASES[0]).state);
render();
statusEl.textContent = 'جاهز. اختار حالة، أو شغّل التفاعل وامسك الشاشة.';

if (window.location.hash === '#run') {
  (async () => {
    busy = true;
    for (const config of CASES) await measure(config);
    busy = false;
    reportEl.value = reportText();
    statusEl.textContent = 'خلص التشغيل التلقائي.';
    document.title = `done ${results.length} ${failures.length}`;
  })();
}
