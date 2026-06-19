/* ============================================================
   AUTOMATA APP — DIAGRAM RENDERER
   SVG-based state diagram renderer, shared by DFA & NFA tabs
   ============================================================ */

/**
 * Render a DFA as a state diagram.
 * Internally extracts edges from δ and delegates to drawAutomaton().
 */
function drawDFA(svgId, dfa) {
  const edges = [];
  for (const s of dfa.states) {
    for (const a of dfa.alphabet) {
      const to = dfa.delta[s][a];
      if (to) edges.push({ from: s, to, label: a });
    }
  }
  drawAutomaton(svgId, dfa.states, edges, dfa.start, dfa.accept);
}

/**
 * Render any automaton (DFA or NFA) given states, edges, start, and accept set.
 *
 * Layout strategy:
 *   - 1 state         → centered
 *   - 2..8 states     → circular arrangement
 *   - 9+ states       → grid (used for NFAs from Thompson's construction)
 *
 * Parallel edges (same from/to) are merged into a single arrow with comma-joined labels.
 * Bidirectional edges get curved to avoid overlap.
 */
function drawAutomaton(svgId, states, edges, start, accept) {
  const svg = document.getElementById(svgId);
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const W = svg.clientWidth || 800;
  const H = svg.clientHeight || 420;

  // ----- 1. Position each state -----
  const positions = {};
  const n = states.length;
  if (n === 0) return;

  if (n === 1) {
    positions[states[0]] = { x: W / 2, y: H / 2 };
  } else if (n <= 8) {
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) * 0.36;
    states.forEach((s, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      positions[s] = { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
    });
  } else {
    const cols = Math.ceil(Math.sqrt(n * (W / H)));
    const rows = Math.ceil(n / cols);
    const dx = W / (cols + 1), dy = H / (rows + 1);
    states.forEach((s, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      positions[s] = { x: dx * (c + 1), y: dy * (r + 1) };
    });
  }

  // ----- 2. Merge parallel edges (same from/to) -----
  const edgeMap = {};
  for (const e of edges) {
    const key = e.from + '||' + e.to;
    if (!edgeMap[key]) edgeMap[key] = { from: e.from, to: e.to, labels: [] };
    edgeMap[key].labels.push(e.label);
  }
  const mergedEdges = Object.values(edgeMap);

  // ----- 3. Define arrow markers -----
  const ns = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(ns, 'defs');
  defs.innerHTML = `
    <marker id="arr-${svgId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#ffb3cc"/>
    </marker>
    <marker id="arr-start-${svgId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#a855f7"/>
    </marker>`;
  svg.appendChild(defs);

  // ----- 4. Draw edges (under nodes) -----
  for (const e of mergedEdges) {
    const p1 = positions[e.from], p2 = positions[e.to];
    if (!p1 || !p2) continue;

    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'edge-group');
    const path = document.createElementNS(ns, 'path');
    const label = document.createElementNS(ns, 'text');
    const radius = 24;

    if (e.from === e.to) {
      // Self-loop: arc above the node
      const cx = p1.x, cy = p1.y;
      const d = `M ${cx - 8},${cy - radius} C ${cx - 32},${cy - radius - 44} ${cx + 32},${cy - radius - 44} ${cx + 8},${cy - radius}`;
      path.setAttribute('d', d);
      path.setAttribute('marker-end', `url(#arr-${svgId})`);
      label.setAttribute('x', cx);
      label.setAttribute('y', cy - radius - 32);
    } else {
      const hasReverse = mergedEdges.find(x => x.from === e.to && x.to === e.from);
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / len, uy = dy / len;
      const x1 = p1.x + ux * radius, y1 = p1.y + uy * radius;
      const x2 = p2.x - ux * radius, y2 = p2.y - uy * radius;

      if (hasReverse) {
        // Curve outward to avoid overlap with reverse edge
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const ox = -uy * 32, oy = ux * 32;
        path.setAttribute('d', `M ${x1},${y1} Q ${mx + ox},${my + oy} ${x2},${y2}`);
        label.setAttribute('x', mx + ox * 0.9);
        label.setAttribute('y', my + oy * 0.9 - 2);
      } else {
        // Straight line
        path.setAttribute('d', `M ${x1},${y1} L ${x2},${y2}`);
        label.setAttribute('x', (x1 + x2) / 2);
        label.setAttribute('y', (y1 + y2) / 2 - 6);
      }
      path.setAttribute('marker-end', `url(#arr-${svgId})`);
    }

    label.textContent = e.labels.join(', ');
    g.appendChild(path);
    g.appendChild(label);
    svg.appendChild(g);
  }

  // ----- 5. Draw nodes on top -----
  for (const s of states) {
    const p = positions[s];
    if (!p) continue;
    const cls = 'node-group' +
                (accept.includes(s) ? ' accept' : '') +
                (s === start ? ' start' : '');
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', cls);
    g.setAttribute('transform', `translate(${p.x},${p.y})`);

    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('class', 'body');
    c.setAttribute('r', 24);
    c.setAttribute('cx', 0);
    c.setAttribute('cy', 0);
    g.appendChild(c);

    if (accept.includes(s)) {
      const c2 = document.createElementNS(ns, 'circle');
      c2.setAttribute('class', 'outer');
      c2.setAttribute('r', 30);
      c2.setAttribute('cx', 0);
      c2.setAttribute('cy', 0);
      g.appendChild(c2);
    }

    const t = document.createElementNS(ns, 'text');
    t.textContent = s.length > 6 ? s.substring(0, 5) + '…' : s;
    g.appendChild(t);
    svg.appendChild(g);

    // Start arrow (from outside the circle)
    if (s === start) {
      const arrow = document.createElementNS(ns, 'path');
      const ax = p.x - 55, ay = p.y;
      arrow.setAttribute('d', `M ${ax},${ay} L ${p.x - 28},${ay}`);
      arrow.setAttribute('class', 'start-arrow');
      arrow.setAttribute('marker-end', `url(#arr-start-${svgId})`);
      svg.appendChild(arrow);
    }
  }
}
