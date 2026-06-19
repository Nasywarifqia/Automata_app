/**
 * cek DFA apakah ekuivalen atau tidak
 *
 * Algoritma:
 *   - Lakukan BFS terhadap state (p, q) mulai dari (start1, start2)
 *   - Jika p ∈ F1 tetapi q ∉ F2 (atau sebaliknya) → TIDAK EKUIVALEN
 *   - Jalur untuk mencapai (p, q) adalah string counter-example
 *   - Jika semua pasangan state yang dapat dijangkau memiliki hasil yang sama → EKUIVALEN
 */
function checkEquivalence() {
    try {
        const d1 = buildDFAFromInputs('eq1');
        const d2 = buildDFAFromInputs('eq2');
        hideEmpty('eq-empty-1');
        hideEmpty('eq-empty-2');
        drawDFA('eq-svg-1', d1);
        drawDFA('eq-svg-2', d2);

        // Alphabets must match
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

        // pathTo[stateKey] = string terpendek untuk mencapai pasangan tersebut
        const pathTo = {};
        pathTo[d1.start + '|||' + d2.start] = '';

        while (queue.length) {
            const [p, q] = queue.shift();
            const key = p + '|||' + q;
            if (visited.has(key)) continue;
            visited.add(key);

            const acc1 = d1.accept.includes(p);
            const acc2 = d2.accept.includes(q);

            // Ditemukan pasangan pembeda
            if (acc1 !== acc2) {
                witness = { p, q, acc1, acc2 };
                counterExample = pathTo[key];
                break;
            }

            // cek state-state berikutnya
            for (const a of alphabet) {
                const p2 = d1.delta[p][a],
                    q2 = d2.delta[q][a];
                if (!p2 || !q2) {
                    witness = { incomplete: true, sym: a, p, q };
                    break;
                }
                const newKey = p2 + '|||' + q2;
                if (!visited.has(newKey) && pathTo[newKey] === undefined) {
                    pathTo[newKey] = pathTo[key] + a;
                }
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
    // DFA #1: accepts strings containing at least one 'a' (2 states)
    document.getElementById('eq1-states').value = 'p0, p1';
    document.getElementById('eq1-alphabet').value = 'a, b';
    document.getElementById('eq1-start').value = 'p0';
    document.getElementById('eq1-accept').value = 'p1';
    document.getElementById('eq1-trans').value =
        'p0,a,p1\np0,b,p0\np1,a,p1\np1,b,p1';

    // DFA #2: same language, different state count (3 states)
    document.getElementById('eq2-states').value = 'r0, r1, r2';
    document.getElementById('eq2-alphabet').value = 'a, b';
    document.getElementById('eq2-start').value = 'r0';
    document.getElementById('eq2-accept').value = 'r1, r2';
    document.getElementById('eq2-trans').value =
        'r0,a,r1\nr0,b,r0\nr1,a,r2\nr1,b,r1\nr2,a,r1\nr2,b,r2';

    ['eq1-states', 'eq1-alphabet', 'eq1-accept',
        'eq2-states', 'eq2-alphabet', 'eq2-accept'
    ]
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