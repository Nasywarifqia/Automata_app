/* 1. UTILITIES */
function parseList(s) {
    return (s || '').split(',').map(x => x.trim()).filter(x => x.length);
}

function parseTransitions(text) {
    const lines = (text || '').split('\n').map(l => l.trim()).filter(l => l.length);
    const trans = [];
    for (const line of lines) {
        const parts = line.split(',').map(p => p.trim());
        if (parts.length !== 3) {
            throw new Error(`Format transisi salah pada baris: "${line}". Gunakan: from,symbol,to`);
        }
        trans.push({ from: parts[0], symbol: parts[1], to: parts[2] });
    }
    return trans;
}

function buildDFAFromInputs(prefix) {
    const states = parseList(document.getElementById(prefix + '-states').value);
    const alphabet = parseList(document.getElementById(prefix + '-alphabet').value);
    const start = document.getElementById(prefix + '-start').value.trim();
    const accept = parseList(document.getElementById(prefix + '-accept').value);
    const transList = parseTransitions(document.getElementById(prefix + '-trans').value);

    if (!states.length) throw new Error('Daftar states masih kosong');
    if (!alphabet.length) throw new Error('Alfabet masih kosong');
    if (!start) throw new Error('Start state belum diisi');
    if (!states.includes(start)) throw new Error(`Start state "${start}" tidak ada di daftar states`);
    for (const a of accept) {
        if (!states.includes(a)) throw new Error(`Accept state "${a}" tidak ada di daftar states`);
    }

    const delta = {};
    for (const s of states) delta[s] = {};
    for (const t of transList) {
        if (!states.includes(t.from)) throw new Error(`State "${t.from}" tidak dikenal`);
        if (!states.includes(t.to)) throw new Error(`State "${t.to}" tidak dikenal`);
        if (!alphabet.includes(t.symbol)) throw new Error(`Simbol "${t.symbol}" tidak ada di alfabet`);
        delta[t.from][t.symbol] = t.to;
    }
    return { states, alphabet, start, accept, delta };
}

function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function showResult(elId, msg, kind) {
    document.getElementById(elId).innerHTML = `<div class="result ${kind || 'info'}">${msg}</div>`;
}

function hideEmpty(id) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }

function showEmpty(id) { const e = document.getElementById(id); if (e) e.style.display = 'flex'; }

function clearSVG(id) {
    const svg = document.getElementById(id);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
}

/* 2. LIVE CHIP PREVIEW */
function setupChips(inputId, chipsId, kind) {
    const input = document.getElementById(inputId);
    const chips = document.getElementById(chipsId);
    if (!input || !chips) return;
    const render = () => {
        const items = input.value.split(',').map(x => x.trim()).filter(x => x);
        if (!items.length) {
            chips.innerHTML = '<span class="chip-empty">(belum ada input)</span>';
            return;
        }
        chips.innerHTML = items.map(s => `<span class="chip ${kind}">${escapeHtml(s)}</span>`).join('');
    };
    input.addEventListener('input', render);
    render();
}

/* 3. TAB 1 — DFA SIMULATOR */
function dfaTest() {
    try {
        const dfa = buildDFAFromInputs('dfa');
        const input = document.getElementById('dfa-input').value;
        let cur = dfa.start;
        const trace = [cur];

        for (const ch of input) {
            if (!dfa.alphabet.includes(ch)) {
                showResult('dfa-result', `Simbol "${ch}" tidak ada di alfabet.\n\n<span class="badge bad">REJECTED</span>`, 'bad');
                return;
            }
            const nxt = dfa.delta[cur][ch];
            if (!nxt) {
                showResult('dfa-result', `Tidak ada transisi dari ${cur} dengan simbol "${ch}".\n\n<span class="badge bad">REJECTED</span>`, 'bad');
                return;
            }
            cur = nxt;
            trace.push(cur);
        }

        const accepted = dfa.accept.includes(cur);
        const traceStr = trace.join(' → ');
        const inputDisplay = input || 'ε (string kosong)';

        if (accepted) {
            showResult('dfa-result',
                `Input  : ${inputDisplay}\nTrace  : ${traceStr}\nState  : ${cur} (accepting)\n\n<span class="badge ok">ACCEPTED</span>`, 'ok');
        } else {
            showResult('dfa-result',
                `Input  : ${inputDisplay}\nTrace  : ${traceStr}\nState  : ${cur} (non-accepting)\n\n<span class="badge bad">REJECTED</span>`, 'bad');
        }
    } catch (e) {
        showResult('dfa-result', 'Error: ' + e.message, 'bad');
    }
}

function dfaRender() {
    try {
        const dfa = buildDFAFromInputs('dfa');
        hideEmpty('dfa-empty');
        drawDFA('dfa-svg', dfa);
        renderTransitionTable('dfa-table', dfa);
    } catch (e) {
        document.getElementById('dfa-table').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
    }
}

function dfaLoadExample() {
    document.getElementById('dfa-states').value = 'q0, q1, q2';
    document.getElementById('dfa-alphabet').value = '0, 1';
    document.getElementById('dfa-start').value = 'q0';
    document.getElementById('dfa-accept').value = 'q2';
    document.getElementById('dfa-trans').value = 'q0,0,q1\nq0,1,q0\nq1,0,q1\nq1,1,q2\nq2,0,q1\nq2,1,q0';
    document.getElementById('dfa-input').value = '0101';
    ['dfa-states', 'dfa-alphabet', 'dfa-accept'].forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    dfaRender();
}

function dfaClear() {
    ['dfa-states', 'dfa-alphabet', 'dfa-start', 'dfa-accept', 'dfa-trans', 'dfa-input']
    .forEach(i => document.getElementById(i).value = '');
    ['dfa-states', 'dfa-alphabet', 'dfa-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    clearSVG('dfa-svg');
    showEmpty('dfa-empty');
    document.getElementById('dfa-table').innerHTML = '';
    document.getElementById('dfa-result').innerHTML = '';
}

function renderTransitionTable(elId, dfa) {
    let html = '<p class="sub-h" style="margin-top:18px">Tabel Transisi</p><table class="tt"><thead><tr><th>δ</th>';
    for (const a of dfa.alphabet) html += `<th>${escapeHtml(a)}</th>`;
    html += '</tr></thead><tbody>';
    for (const s of dfa.states) {
        const marker = (s === dfa.start ? '→ ' : '') + (dfa.accept.includes(s) ? '* ' : '') + escapeHtml(s);
        html += `<tr><th>${marker}</th>`;
        for (const a of dfa.alphabet) html += `<td>${escapeHtml(dfa.delta[s][a] || '—')}</td>`;
        html += '</tr>';
    }
    html += '</tbody></table><div class="hint">→ start state &nbsp; · &nbsp; * accept state</div>';
    document.getElementById(elId).innerHTML = html;
}

/* 4. DIAGRAM RENDERER (SVG) */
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

function drawAutomaton(svgId, states, edges, start, accept) {
    const svg = document.getElementById(svgId);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const W = svg.clientWidth || 800;
    const H = svg.clientHeight || 420;

    const positions = {};
    const n = states.length;
    if (n === 0) return;

    if (n === 1) {
        positions[states[0]] = { x: W / 2, y: H / 2 };
    } else if (n <= 8) {
        const cx = W / 2,
            cy = H / 2;
        const R = Math.min(W, H) * 0.36;
        states.forEach((s, i) => {
            const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
            positions[s] = { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
        });
    } else {
        const cols = Math.ceil(Math.sqrt(n * (W / H)));
        const rows = Math.ceil(n / cols);
        const dx = W / (cols + 1),
            dy = H / (rows + 1);
        states.forEach((s, i) => {
            const r = Math.floor(i / cols),
                c = i % cols;
            positions[s] = { x: dx * (c + 1), y: dy * (r + 1) };
        });
    }

    const edgeMap = {};
    for (const e of edges) {
        const key = e.from + '||' + e.to;
        if (!edgeMap[key]) edgeMap[key] = { from: e.from, to: e.to, labels: [] };
        edgeMap[key].labels.push(e.label);
    }
    const mergedEdges = Object.values(edgeMap);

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

    // Gambar edges terlebih dahulu agar nodes muncul di atas
    for (const e of mergedEdges) {
        const p1 = positions[e.from],
            p2 = positions[e.to];
        if (!p1 || !p2) continue;

        const g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'edge-group');
        const path = document.createElementNS(ns, 'path');
        const label = document.createElementNS(ns, 'text');
        const radius = 24;

        if (e.from === e.to) {
            const cx = p1.x,
                cy = p1.y;
            const d = `M ${cx - 8},${cy - radius} C ${cx - 32},${cy - radius - 44} ${cx + 32},${cy - radius - 44} ${cx + 8},${cy - radius}`;
            path.setAttribute('d', d);
            path.setAttribute('marker-end', `url(#arr-${svgId})`);
            label.setAttribute('x', cx);
            label.setAttribute('y', cy - radius - 32);
        } else {
            const hasReverse = mergedEdges.find(x => x.from === e.to && x.to === e.from);
            const dx = p2.x - p1.x,
                dy = p2.y - p1.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const ux = dx / len,
                uy = dy / len;
            const x1 = p1.x + ux * radius,
                y1 = p1.y + uy * radius;
            const x2 = p2.x - ux * radius,
                y2 = p2.y - uy * radius;

            if (hasReverse) {
                const mx = (x1 + x2) / 2,
                    my = (y1 + y2) / 2;
                const ox = -uy * 32,
                    oy = ux * 32;
                path.setAttribute('d', `M ${x1},${y1} Q ${mx + ox},${my + oy} ${x2},${y2}`);
                label.setAttribute('x', mx + ox * 0.9);
                label.setAttribute('y', my + oy * 0.9 - 2);
            } else {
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

    // Lalu gambar nodes
    for (const s of states) {
        const p = positions[s];
        if (!p) continue;
        const cls = 'node-group' + (accept.includes(s) ? ' accept' : '') + (s === start ? ' start' : '');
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

        if (s === start) {
            const arrow = document.createElementNS(ns, 'path');
            const ax = p.x - 55,
                ay = p.y;
            arrow.setAttribute('d', `M ${ax},${ay} L ${p.x - 28},${ay}`);
            arrow.setAttribute('class', 'start-arrow');
            arrow.setAttribute('marker-end', `url(#arr-start-${svgId})`);
            svg.appendChild(arrow);
        }
    }
}

/* 5. TAB 2 — REGEX → NFA (Thompson's) */
let nfaIdCounter = 0;

function newState() { return 's' + (nfaIdCounter++); }

function regexToPostfix(re) {
    const operators = new Set(['|', '*', '+', '?', '(', ')', '.']);
    const isLiteral = c => !operators.has(c);

    // Insert explicit concat operator '.'
    let out = '';
    for (let i = 0; i < re.length; i++) {
        const c = re[i];
        out += c;
        if (i + 1 < re.length) {
            const n = re[i + 1];
            if ((isLiteral(c) || c === ')' || c === '*' || c === '+' || c === '?') &&
                (isLiteral(n) || n === '(')) {
                out += '.';
            }
        }
    }

    const prec = { '|': 1, '.': 2, '?': 3, '*': 3, '+': 3 };
    const stack = [],
        result = [];
    for (const c of out) {
        if (c === '(') stack.push(c);
        else if (c === ')') {
            while (stack.length && stack[stack.length - 1] !== '(') result.push(stack.pop());
            if (!stack.length) throw new Error('Tanda kurung tidak seimbang');
            stack.pop();
        } else if (prec[c] !== undefined) {
            while (stack.length && stack[stack.length - 1] !== '(' && prec[stack[stack.length - 1]] >= prec[c]) {
                result.push(stack.pop());
            }
            stack.push(c);
        } else {
            result.push(c);
        }
    }
    while (stack.length) {
        const t = stack.pop();
        if (t === '(' || t === ')') throw new Error('Tanda kurung tidak seimbang');
        result.push(t);
    }
    return result.join('');
}

function thompson(postfix) {
    nfaIdCounter = 0;
    const stack = [];

    const make = (sym) => {
        const s = newState(),
            e = newState();
        return { start: s, accept: e, trans: [{ from: s, sym, to: e }], states: new Set([s, e]) };
    };

    const merge = (...frags) => {
        const all = { trans: [], states: new Set() };
        for (const f of frags) {
            for (const t of f.trans) all.trans.push(t);
            for (const s of f.states) all.states.add(s);
        }
        return all;
    };

    for (const c of postfix) {
        if (c === '.') {
            const b = stack.pop(),
                a = stack.pop();
            const m = merge(a, b);
            m.trans.push({ from: a.accept, sym: null, to: b.start });
            m.start = a.start;
            m.accept = b.accept;
            stack.push(m);
        } else if (c === '|') {
            const b = stack.pop(),
                a = stack.pop();
            const s = newState(),
                e = newState();
            const m = merge(a, b);
            m.states.add(s);
            m.states.add(e);
            m.trans.push({ from: s, sym: null, to: a.start });
            m.trans.push({ from: s, sym: null, to: b.start });
            m.trans.push({ from: a.accept, sym: null, to: e });
            m.trans.push({ from: b.accept, sym: null, to: e });
            m.start = s;
            m.accept = e;
            stack.push(m);
        } else if (c === '*') {
            const a = stack.pop();
            const s = newState(),
                e = newState();
            a.states.add(s);
            a.states.add(e);
            a.trans.push({ from: s, sym: null, to: a.start });
            a.trans.push({ from: s, sym: null, to: e });
            a.trans.push({ from: a.accept, sym: null, to: a.start });
            a.trans.push({ from: a.accept, sym: null, to: e });
            a.start = s;
            a.accept = e;
            stack.push(a);
        } else if (c === '+') {
            const a = stack.pop();
            const s = newState(),
                e = newState();
            a.states.add(s);
            a.states.add(e);
            a.trans.push({ from: s, sym: null, to: a.start });
            a.trans.push({ from: a.accept, sym: null, to: a.start });
            a.trans.push({ from: a.accept, sym: null, to: e });
            a.start = s;
            a.accept = e;
            stack.push(a);
        } else if (c === '?') {
            const a = stack.pop();
            const s = newState(),
                e = newState();
            a.states.add(s);
            a.states.add(e);
            a.trans.push({ from: s, sym: null, to: a.start });
            a.trans.push({ from: s, sym: null, to: e });
            a.trans.push({ from: a.accept, sym: null, to: e });
            a.start = s;
            a.accept = e;
            stack.push(a);
        } else {
            stack.push(make(c));
        }
    }

    if (stack.length !== 1) throw new Error('Regex tidak valid');
    return stack[0];
}

let currentNFA = null;

function loadRegexExample(re) {
    document.getElementById('regex-input').value = re;
    regexBuild();
}

function regexBuild() {
    try {
        const re = document.getElementById('regex-input').value.trim();
        if (!re) throw new Error('Regex masih kosong');
        const postfix = regexToPostfix(re);
        const nfa = thompson(postfix);
        currentNFA = nfa;
        hideEmpty('regex-empty');
        const states = [...nfa.states];
        const edges = nfa.trans.map(t => ({ from: t.from, to: t.to, label: t.sym === null ? 'ε' : t.sym }));
        drawAutomaton('regex-svg', states, edges, nfa.start, [nfa.accept]);
        document.getElementById('regex-info').innerHTML =
            `<div class="result info">Regex   : ${escapeHtml(re)}\nPostfix : ${escapeHtml(postfix)}\nStates  : ${nfa.states.size}\nEdges   : ${nfa.trans.length}\nStart   : ${nfa.start}\nAccept  : ${nfa.accept}</div>`;
    } catch (e) {
        document.getElementById('regex-info').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
    }
}

function epsilonClosure(nfa, states) {
    const stack = [...states];
    const closure = new Set(states);
    while (stack.length) {
        const s = stack.pop();
        for (const t of nfa.trans) {
            if (t.from === s && t.sym === null && !closure.has(t.to)) {
                closure.add(t.to);
                stack.push(t.to);
            }
        }
    }
    return closure;
}

function nfaAccept(nfa, input) {
    let cur = epsilonClosure(nfa, [nfa.start]);
    for (const ch of input) {
        const next = new Set();
        for (const s of cur) {
            for (const t of nfa.trans) {
                if (t.from === s && t.sym === ch) next.add(t.to);
            }
        }
        cur = epsilonClosure(nfa, [...next]);
        if (cur.size === 0) return false;
    }
    return cur.has(nfa.accept);
}

function regexTest() {
    try {
        if (!currentNFA) regexBuild();
        if (!currentNFA) return;
        const s = document.getElementById('regex-test').value;
        const ok = nfaAccept(currentNFA, s);
        const disp = s || 'ε (string kosong)';
        const re = document.getElementById('regex-input').value;
        if (ok) {
            showResult('regex-result', `Input : ${disp}\nRegex : ${re}\n\n<span class="badge ok">ACCEPTED</span>`, 'ok');
        } else {
            showResult('regex-result', `Input : ${disp}\nRegex : ${re}\n\n<span class="badge bad">REJECTED</span>`, 'bad');
        }
    } catch (e) {
        showResult('regex-result', 'Error: ' + e.message, 'bad');
    }
}

/* 6. TAB 3 — DFA MINIMIZER */
function removeUnreachable(dfa) {
    const reachable = new Set([dfa.start]);
    const queue = [dfa.start];
    while (queue.length) {
        const s = queue.shift();
        for (const a of dfa.alphabet) {
            const t = dfa.delta[s][a];
            if (t && !reachable.has(t)) {
                reachable.add(t);
                queue.push(t);
            }
        }
    }
    const states = dfa.states.filter(s => reachable.has(s));
    const accept = dfa.accept.filter(s => reachable.has(s));
    const delta = {};
    for (const s of states) delta[s] = {...dfa.delta[s] };
    return { states, alphabet: dfa.alphabet, start: dfa.start, accept, delta };
}

function minimizeDFA(dfa) {
    dfa = removeUnreachable(dfa);
    const acceptSet = new Set(dfa.accept);
    const nonAccept = dfa.states.filter(s => !acceptSet.has(s));
    let partitions = [];
    if (dfa.accept.length) partitions.push(new Set(dfa.accept));
    if (nonAccept.length) partitions.push(new Set(nonAccept));

    const partOf = s => partitions.findIndex(p => p.has(s));

    let changed = true;
    while (changed) {
        changed = false;
        const newParts = [];
        for (const p of partitions) {
            const groups = new Map();
            for (const s of p) {
                const sig = dfa.alphabet.map(a => {
                    const t = dfa.delta[s][a];
                    return t ? partOf(t) : -1;
                }).join('|');
                if (!groups.has(sig)) groups.set(sig, new Set());
                groups.get(sig).add(s);
            }
            if (groups.size > 1) changed = true;
            for (const g of groups.values()) newParts.push(g);
        }
        partitions = newParts;
    }

    const reps = partitions.map(p => [...p].sort().join('_'));
    const partIdx = s => partitions.findIndex(p => p.has(s));
    const newStates = reps.slice();
    const newStart = reps[partIdx(dfa.start)];
    const newAccept = [];
    partitions.forEach((p, i) => {
        if ([...p].some(s => acceptSet.has(s))) newAccept.push(reps[i]);
    });
    const newDelta = {};
    for (let i = 0; i < partitions.length; i++) {
        newDelta[reps[i]] = {};
        const rep = [...partitions[i]][0];
        for (const a of dfa.alphabet) {
            const t = dfa.delta[rep][a];
            if (t) newDelta[reps[i]][a] = reps[partIdx(t)];
        }
    }
    return {
        states: newStates,
        alphabet: dfa.alphabet,
        start: newStart,
        accept: newAccept,
        delta: newDelta,
        partitions,
        origStates: dfa.states
    };
}

function minimize() {
    try {
        const dfa = buildDFAFromInputs('min');
        const min = minimizeDFA(dfa);
        hideEmpty('min-empty-1');
        hideEmpty('min-empty-2');
        drawDFA('min-svg-orig', dfa);
        drawDFA('min-svg-new', min);

        let info = `State asli    : ${dfa.states.length}\nState minimal : ${min.states.length}\nReduksi       : ${dfa.states.length - min.states.length} state\n\nKelas ekuivalen:\n`;
        min.partitions.forEach((p, i) => { info += `  [${i + 1}] { ${[...p].join(', ')} }\n`; });
        document.getElementById('min-info').innerHTML = `<div class="result info">${info}</div>`;

        let html = '<div class="grid-2 spaced"><div><p class="sub-h">Tabel DFA Asli</p>' +
            transitionTableHTML(dfa) +
            '</div><div><p class="sub-h">Tabel DFA Minimal</p>' +
            transitionTableHTML(min) + '</div></div>';
        document.getElementById('min-tables').innerHTML = html;
    } catch (e) {
        document.getElementById('min-info').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
    }
}

function transitionTableHTML(dfa) {
    let html = '<table class="tt"><thead><tr><th>δ</th>';
    for (const a of dfa.alphabet) html += `<th>${escapeHtml(a)}</th>`;
    html += '</tr></thead><tbody>';
    for (const s of dfa.states) {
        const marker = (s === dfa.start ? '→ ' : '') + (dfa.accept.includes(s) ? '* ' : '') + escapeHtml(s);
        html += `<tr><th>${marker}</th>`;
        for (const a of dfa.alphabet) html += `<td>${escapeHtml(dfa.delta[s][a] || '—')}</td>`;
        html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
}

function minLoadExample() {
    document.getElementById('min-states').value = 'A, B, C, D, E, F';
    document.getElementById('min-alphabet').value = '0, 1';
    document.getElementById('min-start').value = 'A';
    document.getElementById('min-accept').value = 'C, D, E';
    document.getElementById('min-trans').value = 'A,0,B\nA,1,C\nB,0,A\nB,1,D\nC,0,E\nC,1,F\nD,0,E\nD,1,F\nE,0,E\nE,1,F\nF,0,F\nF,1,F';
    ['min-states', 'min-alphabet', 'min-accept'].forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    minimize();
}

function minClear() {
    ['min-states', 'min-alphabet', 'min-start', 'min-accept', 'min-trans']
    .forEach(i => document.getElementById(i).value = '');
    ['min-states', 'min-alphabet', 'min-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    clearSVG('min-svg-orig');
    clearSVG('min-svg-new');
    showEmpty('min-empty-1');
    showEmpty('min-empty-2');
    document.getElementById('min-info').innerHTML = '';
    document.getElementById('min-tables').innerHTML = '';
}

/* 7. TAB 4 — DFA EQUIVALENCE */
function checkEquivalence() {
    try {
        const d1 = buildDFAFromInputs('eq1');
        const d2 = buildDFAFromInputs('eq2');
        hideEmpty('eq-empty-1');
        hideEmpty('eq-empty-2');
        drawDFA('eq-svg-1', d1);
        drawDFA('eq-svg-2', d2);

        const a1 = [...d1.alphabet].sort().join(',');
        const a2 = [...d2.alphabet].sort().join(',');
        if (a1 !== a2) {
            showResult('eq-result',
                `Alfabet berbeda — tidak ekuivalen.\nDFA #1: { ${a1} }\nDFA #2: { ${a2} }\n\n<span class="badge bad">NOT EQUIVALENT</span>`, 'bad');
            return;
        }

        const alphabet = d1.alphabet;
        const visited = new Set();
        const queue = [
            [d1.start, d2.start]
        ];
        let witness = null;
        let counterExample = '';
        const pathTo = {};
        pathTo[d1.start + '|||' + d2.start] = '';

        while (queue.length) {
            const [p, q] = queue.shift();
            const key = p + '|||' + q;
            if (visited.has(key)) continue;
            visited.add(key);

            const acc1 = d1.accept.includes(p),
                acc2 = d2.accept.includes(q);
            if (acc1 !== acc2) {
                witness = { p, q, acc1, acc2 };
                counterExample = pathTo[key];
                break;
            }

            for (const a of alphabet) {
                const p2 = d1.delta[p][a],
                    q2 = d2.delta[q][a];
                if (!p2 || !q2) { witness = { incomplete: true, sym: a, p, q }; break; }
                const newKey = p2 + '|||' + q2;
                if (!visited.has(newKey) && pathTo[newKey] === undefined) pathTo[newKey] = pathTo[key] + a;
                queue.push([p2, q2]);
            }
            if (witness) break;
        }

        if (!witness) {
            showResult('eq-result',
                `Keduanya menerima bahasa yang sama.\nPasangan state diuji: ${visited.size}\n\n<span class="badge ok">EQUIVALENT</span>`, 'ok');
        } else if (witness.incomplete) {
            showResult('eq-result',
                `DFA tidak lengkap pada pasangan (${witness.p}, ${witness.q}) dengan simbol "${witness.sym}".\n\n<span class="badge bad">NOT EQUIVALENT</span>`, 'bad');
        } else {
            const ex = counterExample || 'ε';
            showResult('eq-result',
                `Counter-example: string "${ex}"\n  DFA #1 berakhir di ${witness.p} (${witness.acc1 ? 'accept' : 'reject'})\n  DFA #2 berakhir di ${witness.q} (${witness.acc2 ? 'accept' : 'reject'})\n\n<span class="badge bad">NOT EQUIVALENT</span>`, 'bad');
        }
    } catch (e) {
        showResult('eq-result', 'Error: ' + e.message, 'bad');
    }
}

function eqLoadExample() {
    document.getElementById('eq1-states').value = 'p0, p1';
    document.getElementById('eq1-alphabet').value = 'a, b';
    document.getElementById('eq1-start').value = 'p0';
    document.getElementById('eq1-accept').value = 'p1';
    document.getElementById('eq1-trans').value = 'p0,a,p1\np0,b,p0\np1,a,p1\np1,b,p1';
    document.getElementById('eq2-states').value = 'r0, r1, r2';
    document.getElementById('eq2-alphabet').value = 'a, b';
    document.getElementById('eq2-start').value = 'r0';
    document.getElementById('eq2-accept').value = 'r1, r2';
    document.getElementById('eq2-trans').value = 'r0,a,r1\nr0,b,r0\nr1,a,r2\nr1,b,r1\nr2,a,r1\nr2,b,r2';
    ['eq1-states', 'eq1-alphabet', 'eq1-accept', 'eq2-states', 'eq2-alphabet', 'eq2-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    checkEquivalence();
}

function eqClear() {
    ['eq1-states', 'eq1-alphabet', 'eq1-start', 'eq1-accept', 'eq1-trans',
        'eq2-states', 'eq2-alphabet', 'eq2-start', 'eq2-accept', 'eq2-trans'
    ]
    .forEach(i => document.getElementById(i).value = '');
    ['eq1-states', 'eq1-alphabet', 'eq1-accept', 'eq2-states', 'eq2-alphabet', 'eq2-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));
    clearSVG('eq-svg-1');
    clearSVG('eq-svg-2');
    showEmpty('eq-empty-1');
    showEmpty('eq-empty-2');
    document.getElementById('eq-result').innerHTML = '';
}

/* 8. EVENT DELEGATION & TAB SWITCHING */

const ACTIONS = {
    'dfa-render': dfaRender,
    'dfa-example': dfaLoadExample,
    'dfa-clear': dfaClear,
    'dfa-test': dfaTest,
    'regex-build': regexBuild,
    'regex-ex1': () => loadRegexExample('(a|b)*abb'),
    'regex-ex2': () => loadRegexExample('(0|1)*0(0|1)'),
    'regex-ex3': () => loadRegexExample('a(b|c)+d?'),
    'regex-test': regexTest,
    'min-run': minimize,
    'min-example': minLoadExample,
    'min-clear': minClear,
    'eq-check': checkEquivalence,
    'eq-example': eqLoadExample,
    'eq-clear': eqClear,
};

document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    const fn = ACTIONS[btn.dataset.action];
    if (fn) fn();
});

// Tab switching
function setupTabs() {
    document.querySelectorAll('#tabs button').forEach(b => {
        b.onclick = () => {
            document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            const t = b.dataset.tab;
            document.querySelectorAll('.tab-content').forEach(s => {
                s.hidden = s.dataset.tab !== t;
            });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
    });
}

// Bootstrap 
window.addEventListener('DOMContentLoaded', () => {
    setupChips('dfa-states', 'dfa-states-chips', '');
    setupChips('dfa-alphabet', 'dfa-alphabet-chips', 'warm');
    setupChips('dfa-accept', 'dfa-accept-chips', 'accept');
    setupChips('min-states', 'min-states-chips', '');
    setupChips('min-alphabet', 'min-alphabet-chips', 'warm');
    setupChips('min-accept', 'min-accept-chips', 'accept');
    setupChips('eq1-states', 'eq1-states-chips', '');
    setupChips('eq1-alphabet', 'eq1-alphabet-chips', 'warm');
    setupChips('eq1-accept', 'eq1-accept-chips', 'accept');
    setupChips('eq2-states', 'eq2-states-chips', '');
    setupChips('eq2-alphabet', 'eq2-alphabet-chips', 'warm');
    setupChips('eq2-accept', 'eq2-accept-chips', 'accept');
    setupTabs();
});