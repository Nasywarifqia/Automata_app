//  State ID counter 
let nfaIdCounter = 0;

function newState() { return 's' + (nfaIdCounter++); }

// ===== Currently built NFA, cached for testing =====
let currentNFA = null;

/**
 * Ubah regex infix menjadi postfix menggunakan algoritma shunting-yard
 * Tambahkan operator konkatenasi eksplisit '.' terlebih dahulu
 *
 * Prioritas operator (tinggi ke rendah): * + ?  >  .  >  | */
function regexToPostfix(re) {
    const operators = new Set(['|', '*', '+', '?', '(', ')', '.']);
    const isLiteral = c => !operators.has(c);

    // Step 1: insert explicit concat operator '.'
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

    // Step 2: shunting-yard
    const prec = { '|': 1, '.': 2, '?': 3, '*': 3, '+': 3 };
    const stack = [],
        result = [];
    for (const c of out) {
        if (c === '(') {
            stack.push(c);
        } else if (c === ')') {
            while (stack.length && stack[stack.length - 1] !== '(') result.push(stack.pop());
            if (!stack.length) throw new Error('Tanda kurung tidak seimbang');
            stack.pop();
        } else if (prec[c] !== undefined) {
            while (stack.length && stack[stack.length - 1] !== '(' &&
                prec[stack[stack.length - 1]] >= prec[c]) {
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

/**
 * Thompson's construction: buat NFA dari regex postfix.
 *
 * NFA fragment: { 5 tuple }
 */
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
            // Concatenation A·B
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
            // Kleene star A*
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
            // saatu atau lebih: A+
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
            // Optional: A?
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
        const edges = nfa.trans.map(t => ({
            from: t.from,
            to: t.to,
            label: t.sym === null ? 'ε' : t.sym
        }));
        drawAutomaton('regex-svg', states, edges, nfa.start, [nfa.accept]);

        document.getElementById('regex-info').innerHTML =
            `<div class="result info">Regex   : ${escapeHtml(re)}\nPostfix : ${escapeHtml(postfix)}\nStates  : ${nfa.states.size}\nEdges   : ${nfa.trans.length}\nStart   : ${nfa.start}\nAccept  : ${nfa.accept}</div>`;
    } catch (e) {
        document.getElementById('regex-info').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
    }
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