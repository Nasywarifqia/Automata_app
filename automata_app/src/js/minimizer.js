/**
 * hapus states unreachable
 */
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

/**
 * Minimalkan DFA menggunakan penyempurnaan partisi.
 * Algoritma:
 *   1. Hapus state yang tidak dapat dijangkau
 *   2. Mulai dengan partisi { state penerima }, { state bukan penerima }
 *   3. Lakukan pemisahan secara berulang:
 *      state yang berada dalam partisi yang sama harus memiliki transisi
 *      ke partisi yang sama untuk setiap simbol; jika tidak, pisahkan state tersebut
 *   4. Ulangi sampai partisi stabil
 *   5. Setiap partisi akhir menjadi satu state pada DFA yang telah diminimalkan
 */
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
            // Group states by their transition-signature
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

    // buat minimisasinya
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
        partitions, // for displaying equivalence classes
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
        min.partitions.forEach((p, i) => {
            info += `  [${i + 1}] { ${[...p].join(', ')} }\n`;
        });
        document.getElementById('min-info').innerHTML = `<div class="result info">${info}</div>`;

        const html =
            '<div class="grid-2 spaced"><div><p class="sub-h">Tabel DFA Asli</p>' +
            transitionTableHTML(dfa) +
            '</div><div><p class="sub-h">Tabel DFA Minimal</p>' +
            transitionTableHTML(min) + '</div></div>';
        document.getElementById('min-tables').innerHTML = html;
    } catch (e) {
        document.getElementById('min-info').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
    }
}

function minLoadExample() {
    document.getElementById('min-states').value = 'A, B, C, D, E, F';
    document.getElementById('min-alphabet').value = '0, 1';
    document.getElementById('min-start').value = 'A';
    document.getElementById('min-accept').value = 'C, D, E';
    document.getElementById('min-trans').value =
        'A,0,B\nA,1,C\nB,0,A\nB,1,D\nC,0,E\nC,1,F\nD,0,E\nD,1,F\nE,0,E\nE,1,F\nF,0,F\nF,1,F';

    ['min-states', 'min-alphabet', 'min-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));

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