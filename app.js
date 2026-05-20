// ── keyword marquees ──
const KEYWORDS = {
  left: [
    'Chemoinformatics', 'Drug Discovery', 'Artificial Intelligence', 'Machine Learning',
    'Computational Chemistry', 'Medicinal Chemistry', 'Reaction Informatics',
    'Predictive Modelling', 'Generative Design', 'Retrosynthesis', 'QSAR',
    'Peptide Informatics', 'Synthetic Accessibility', 'Scientific Software',
    'Data-driven Modelling', 'Pharmaceutical Research', 'Chemical Data Science',
  ],
  right: [
    'Software Engineering', 'Scientific Computing', 'Data Engineering', 'Data Pipelines',
    'Workflow Automation', 'Cloud Computing', 'Infrastructure Engineering',
    'Platform Engineering', 'DevOps', 'MLOps', 'CI/CD', 'Distributed Systems',
    'System Design', 'Backend Development', 'API Development', 'Microservices',
    'Scalable Systems', 'HPC', 'Infrastructure as Code', 'Model Deployment',
    'ML Infrastructure', 'Data Platforms', 'Enterprise Software',
  ],
};

function buildMarquee(selector, words) {
  const track = document.querySelector(selector);
  // duplicate the list so the keyframe -50% translate produces a seamless loop
  const html = [...words, ...words]
    .map(w => `<span>${w}</span><span class="sep">·</span>`)
    .join('');
  track.innerHTML = html;
}

buildMarquee('.marquee-track--left',  KEYWORDS.left);
buildMarquee('.marquee-track--right', KEYWORDS.right);


// ── molecular network background ──
(function () {
  const canvas = document.getElementById('mol-canvas');
  const ctx    = canvas.getContext('2d');
  const HUES   = ['0,200,150', '61,158,255'];
  const COUNT  = 68;
  const BOND   = 140;

  let W, H, nodes;
  const rand = (a, b) => Math.random() * (b - a) + a;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function init() {
    nodes = Array.from({ length: COUNT }, () => ({
      x:   rand(0, W),
      y:   rand(0, H),
      vx:  rand(-0.25, 0.25),
      vy:  rand(-0.25, 0.25),
      r:   rand(1.2, 3.2),
      hue: Math.random() < 0.65 ? HUES[0] : HUES[1],
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);

    for (const n of nodes) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < -20)    n.x = W + 20;
      if (n.x > W + 20) n.x = -20;
      if (n.y < -20)    n.y = H + 20;
      if (n.y > H + 20) n.y = -20;
    }

    ctx.lineWidth = 0.7;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d  = Math.hypot(dx, dy);
        if (d < BOND) {
          ctx.strokeStyle = `rgba(${a.hue},${(1 - d / BOND) * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    for (const n of nodes) {
      ctx.fillStyle = `rgba(${n.hue},0.9)`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  resize();
  init();
  frame();
  window.addEventListener('resize', () => { resize(); init(); });
})();

// ── publications ──
(function () {
  const AUTHOR_ID  = '1381233727';
  const API_URL    = `https://api.semanticscholar.org/graph/v1/author/${AUTHOR_ID}/papers`
                   + `?fields=title,year,venue,citationCount,externalIds&limit=50`;

  // Papers attributed to a split/abbreviated profile on Semantic Scholar
  // and therefore missing from the author query.
  const EXTRA_IDS  = ['e1a7f8f0f139636a77594b541c187d3ee966ff4b'];
  const EXTRA_URL  = `https://api.semanticscholar.org/graph/v1/paper/batch`;

  const pubBox   = document.getElementById('pub-box');
  const pubList  = document.getElementById('pub-list');
  let   loaded   = false;

  pubBox.addEventListener('toggle', () => {
    if (!pubBox.open || loaded) return;
    loaded = true;

    pubList.innerHTML = '<li class="pub-loading">Loading…</li>';

    const authorFetch = fetch(API_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const extraFetch  = fetch(EXTRA_URL + '?fields=title,year,venue,citationCount,externalIds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: EXTRA_IDS }),
    }).then(r => r.ok ? r.json() : []).catch(() => []);

    Promise.all([authorFetch, extraFetch])
      .then(([authorData, extraData]) => {
        const papers = [...(authorData.data || []), ...(Array.isArray(extraData) ? extraData : [])];
        render(papers);
      })
      .catch(() => { pubList.innerHTML = '<li class="pub-error">Could not load publications.</li>'; });
  });

  function render(papers) {
    // Dedup by a normalised prefix of the title (alphanumeric only, first 60 chars).
    // Covers cases where the same paper appears with minor wording/punctuation
    // differences (e.g. "ELN" vs "Electronic Lab Notebook"). When a collision
    // occurs, keep whichever record is most complete (DOI > venue > citations).
    const score = p => (p.externalIds && p.externalIds.DOI ? 4 : 0)
                     + (p.venue ? 2 : 0)
                     + (p.citationCount || 0) / 1000;
    const key = t => t.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);

    const best = new Map();
    for (const p of papers) {
      const k = key(p.title);
      const prev = best.get(k);
      if (!prev || score(p) > score(prev)) best.set(k, p);
    }

    const unique = [...best.values()].sort((a, b) => (b.year || 0) - (a.year || 0));

    pubList.innerHTML = unique.map(p => {
      const doi   = p.externalIds && p.externalIds.DOI;
      const href  = doi ? `https://doi.org/${doi}` : null;
      const title = href
        ? `<a class="pub-title" href="${href}" target="_blank" rel="noopener">${esc(p.title)}</a>`
        : `<span class="pub-title">${esc(p.title)}</span>`;
      const venue = p.venue ? `<span class="pub-venue">${esc(p.venue)}</span>` : '';
      return `<li class="pub-item">
        ${title}
        <div class="pub-meta">
          <span class="pub-year">${p.year || '—'}</span>
          ${venue}
        </div>
      </li>`;
    }).join('');
  }

  function esc(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}());
