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
