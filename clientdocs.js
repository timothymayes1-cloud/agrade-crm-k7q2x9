/* A-Grade Gutters client documents, shown with the client's estimate link (client.html).
   Each document is a printable sheet in the same style as the estimate.
   AGBDocs.list(d) gives the tabs for a client's link; AGBDocs.body(key, d, h) gives one document's body.
   h = helpers from client.html: {esc, money, fmtDate, num, totals}.
   The legal wording (warranty, Florida notices, payment authorization) needs a Florida attorney's review before real use. */
(function(){
  const P = '321-890-5152';
  const li = a => '<ul style="margin:6px 0 14px;padding-left:20px;line-height:1.6">' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  const sec = (t, html) => '<div style="margin-bottom:18px"><div class="lab">' + t + '</div>' + html + '</div>';
  const box = (html, c) => '<div style="border:1px solid var(--line);border-radius:6px;padding:12px 14px;margin:10px 0;' + (c || '') + '">' + html + '</div>';
  const INSPECT = ['Every run slopes toward its downspout: water test with no standing water', 'Seams, corners and end caps sealed with no drips', 'Hangers secure and evenly spaced, gutter tight to the fascia', 'Downspouts strapped to the wall, outlets sealed', 'Splash blocks in place, water carried away from the foundation', 'Gutters match the plan on your estimate (runs, downspout spots, color)', 'No dents, scratches or loose pieces', 'Old gutters, scraps and screws cleaned up from the yard, roof and driveway', 'Photos taken of every side of the house'];
  const check = (a, done) => '<table>' + a.map((x, i) => '<tr><td style="width:34px;text-align:center;font-size:18px;' + (done && done[i] ? 'color:#2f8f4e;font-weight:700' : '') + '">' + (done && done[i] ? '☑' : '☐') + '</td><td>' + x + '</td></tr>').join('') + '</table>';

  function receipts(d) {
    const pays = (d.payments || []).slice().sort((a, b) => String(a.pay_date).localeCompare(String(b.pay_date)));
    if (pays.length) return pays;
    return d.paid ? [{ id: 'paid', pay_date: d.doc_date, amount: d.paid, method: '' }] : [];
  }

  function list(d) {
    const out = [{ k: 'estimate', t: d.kind === 'invoice' ? 'Invoice' : 'Signed estimate' }];
    receipts(d).forEach((p, i) => out.push({ k: 'receipt' + (i + 1), t: 'Receipt ' + (i + 1) }));
    const ph = d.photos || {};
    if ((ph.before || []).length || (ph.after || []).length) out.push({ k: 'photos', t: 'Photos' });
    out.push({ k: 'payment', t: 'Payment terms' }, { k: 'warranty', t: 'Warranty' }, { k: 'inspection', t: 'Inspection checklist' },
      { k: 'specs', t: 'Specs' }, { k: 'install', t: 'Install day' }, { k: 'care', t: 'Gutter care' });
    return out;
  }

  function title(k) {
    if (/^receipt/.test(k)) return 'RECEIPT';
    return { payment: 'PAYMENT TERMS', warranty: 'WARRANTY', photos: 'PHOTOS', inspection: 'INSPECTION', specs: 'SPECS', install: 'INSTALL DAY', care: 'GUTTER CARE' }[k] || '';
  }

  function receipt(i, d, h) {
    const pays = receipts(d), p = pays[i], c = d.client || {};
    if (!p) return '<p>Receipt not found.</p>';
    const total = h.totals({ ...d, kind: 'estimate' }).total, before = pays.slice(0, i).reduce((s, x) => s + h.num(x.amount), 0);
    const after = before + h.num(p.amount), bal = Math.max(0, Math.round((total - after) * 100) / 100), full = total > 0 && bal <= 0;
    return '<div class="who"><div><div class="lab">Received from</div><b>' + h.esc(c.name) + '</b><br>' + h.esc(d.job_address || c.address || '') + '</div>' +
      '<div><div class="lab">Date paid</div><b>' + h.fmtDate(p.pay_date) + '</b></div>' +
      '<div><div class="lab">Receipt number</div><b>' + h.esc(d.number) + '-' + (i + 1) + '</b></div></div>' +
      '<table><tr><th>For</th><th class="r">Amount</th></tr><tr><td>' + (i === 0 && pays.length === 1 && !full ? 'Deposit (50%)' : full ? 'Final payment (balance)' : 'Payment') +
      ' on ' + (d.kind === 'invoice' ? 'invoice' : 'estimate') + ' #' + h.esc(d.number) + (p.method ? ' · ' + h.esc(p.method) : '') + '</td><td class="r">' + h.money(p.amount) + '</td></tr></table>' +
      '<div class="tot"><div><span>Job total</span><span>' + h.money(total) + '</span></div><div><span>Paid to date</span><span>' + h.money(after) + '</span></div>' +
      '<div class="big"><span>' + (full ? 'Paid in full' : 'Balance') + '</span><span>' + h.money(bal) + '</span></div></div>' +
      (full ? box('<b>Paid in full. Thank you!</b> Your 5-year workmanship warranty is now active.', 'background:#dff2e5;border-color:#b9e0c6') :
        box('The balance is charged to your card on file the day after your gutters pass final inspection. We text you the day before.'));
  }

  const grid = urls => '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin:8px 0 18px">' +
    urls.map(u => '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;border:1px solid var(--line);display:block"></a>').join('') + '</div>';
  const BODY = {
    photos: (d, h) => {
      const ph = d.photos || {}, b = ph.before || [], a = ph.after || [], full = h.paidInFull ? h.paidInFull(d) : false;
      return sec('Before', b.length ? grid(b) : '<p class="muted">Before photos are added at your estimate.</p>') +
        sec('After', full && a.length ? grid(a) : '<p class="muted">' + (full ? 'After photos are on the way.' : 'After photos are added here with your final receipt, once your gutters pass final inspection.') + '</p>');
    },
    payment: (d, h) => {
      const t = h.totals({ ...d, kind: 'estimate' }).total, dep = h.num(d.deposit) || Math.round(t * 50) / 100;
      return sec('How you pay', li([
        '<b>50% deposit at signing:</b> ' + h.money(dep) + ', paid by card when you sign the estimate.',
        '<b>50% after final inspection:</b> ' + h.money(Math.max(0, t - dep)) + ', charged to the same card the day after your gutters pass our final inspection.',
        'We text you the day before the final charge, and a receipt after each payment.',
        'If anything on the inspection checklist isn\'t right, we fix it first. You are not charged until it passes.'])) +
        sec('Card authorization', '<p style="line-height:1.55">By signing the estimate, you authorize A-Grade Gutters to keep your card on file with our payment processor (Stripe) and to charge it for the balance shown above once your gutters pass final inspection. We never see or store your full card number. To use a different card or payment method, text ' + P + ' before the inspection.</p>');
    },
    warranty: (d, h) => sec('5-year workmanship warranty', '<p style="line-height:1.55">A-Grade Gutters warrants the installation work at the address above for <b>5 years</b> from the date the job is paid in full. If something we installed fails because of how we installed it, we come back and fix it at no charge.</p>') +
      sec('Covered', li(['Leaks at seams, corners, end caps and downspout outlets', 'Gutters sagging or pulling away from the fascia', 'Loose hangers, brackets or downspout straps', 'Gutters that hold standing water because of the slope we set'])) +
      sec('Not covered', li(['Damage from hurricanes, tornadoes, falling trees or limbs, hail or other storms', 'Ladders, impacts, or changes or repairs made by others', 'Clogs from leaves and debris (cleaning is normal upkeep)', 'Rotted or damaged fascia, soffit or roof edge that was there before or develops later', 'Finish and color fading (covered by the manufacturer, not this warranty)', 'Ground settling, landscaping or drainage beyond the splash block'])) +
      sec('How to make a claim', '<p style="line-height:1.55">Text a photo and your address to <b>' + P + '</b>. We reply within one business day and set a time to come look.</p>') +
      sec('Products', '<p>6-inch seamless aluminum gutters, 3x4 downspouts and splash blocks.</p>'),
    inspection: (d, h) => {
      const ins = d.inspection || {}, done = ins.checked || [], n = INSPECT.filter((x, i) => done[i]).length;
      const status = ins.passed_at ? box('<b>Passed final inspection on ' + h.fmtDate(ins.passed_at) + '.</b> Every item checked.', 'background:#dff2e5;border-color:#b9e0c6')
        : n ? box('<b>Inspection in progress:</b> ' + n + ' of ' + INSPECT.length + ' items checked.', 'background:var(--mist)')
        : box('<b>Not inspected yet.</b> We check off each item at your final inspection, and this page updates as we go.', 'background:var(--mist)');
      return '<p style="line-height:1.55;margin-top:0">Before we charge the final 50%, we walk the whole job, run water through every run, and grade it. We take photos of each item. If anything fails, we fix it before you pay.</p>' +
        status + check(INSPECT, done);
    },
    specs: (d, h) => {
      const dr = d.drawing || (d.client || {}).drawing, t = dr && window.AGBDraw ? AGBDraw.totals(dr) : null, K = { gutter: 'Gutters', fascia: 'Fascia', soffit: 'Soffit' };
      const rows = t ? Object.keys(K).filter(k => t[k]).map(k => '<tr><td>' + K[k] + '</td><td class="r">' + t[k] + ' ft</td></tr>').join('') +
        (t.spouts ? '<tr><td>Downspouts</td><td class="r">' + t.spouts + '</td></tr>' : '') : '';
      return (rows ? sec('Your job', '<table><tr><th>Item</th><th class="r">Amount</th></tr>' + rows + '</table><p class="muted">Measured from the gutter plan on your estimate.</p>') : '') +
        sec('Gutters', li(['6-inch K-style seamless aluminum, formed on site to fit each run', '.032-inch aluminum, baked-enamel finish in white or black', 'Hidden hangers about every 2 feet, screwed into the fascia', 'Sloped toward each downspout so water doesn\'t stand', 'Seams only at corners, sealed with gutter sealant; end caps sealed and riveted'])) +
        sec('Downspouts', li(['3x4-inch aluminum, same color as the gutters', 'Strapped to the wall at the top, bottom and every 6 feet between', 'Sealed outlets, with elbows at the bottom', 'Splash block at every downspout to carry water away from the foundation'])) +
        sec('Built for Florida', '<p style="line-height:1.55">Sized and secured for Florida storms. Every job is water-tested, inspected and graded with photos before final payment.</p>');
    },
    install: (d, h) => sec('Before we come', li(['You don\'t need to be home. We work outside only.', 'Move cars out of the driveway and away from the walls of the house.', 'Keep pets inside and unlock any side gates.', 'Clear patio furniture, grills and planters from along the walls if you can.'])) +
      sec('The day of', li(['We text you the crew\'s arrival time that morning.', 'Most homes take one day. Expect ladders and some noise.', 'We take the old gutters away and clean up before we leave.'])) +
      sec('After', li(['We text you when the gutters are done.', 'Then we do a final inspection and grade the job with photos. You don\'t need to be home for that either.', 'Questions any time: text ' + P + '.'])),
    care: (d, h) => sec('Twice a year', li(['Clean gutters and downspouts before hurricane season (May) and again in late fall.', 'Trim branches that hang over the roof. They are the main source of clogs.'])) +
      sec('After big storms', li(['Walk around the house. Look for gutters pulling away, bent downspouts or splash blocks that moved.', 'Put splash blocks back so water runs away from the foundation.'])) +
      sec('Don\'t', li(['Lean ladders on the gutters. Set the ladder on the roof edge or use a stand-off.', 'Hang heavy decorations from the gutters.', 'Pressure-wash straight into seams.'])) +
      box('<b>Want us to do it?</b> We offer gutter cleaning. Text ' + P + ' and we\'ll put you on the schedule.', 'background:var(--mist)')
  };

  function body(k, d, h) {
    const m = /^receipt(\d+)$/.exec(k);
    if (m) return receipt(+m[1] - 1, d, h);
    return BODY[k] ? BODY[k](d, h) : '';
  }

  window.AGBDocs = { list, title, body, receipts, INSPECT };
})();
