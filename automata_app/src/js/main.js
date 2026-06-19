/* Urutan pemuatan di index.html:
     1. utils.js
     2. chips.js
     3. diagram.js
     4. dfa-simulator.js
     5. regex-nfa.js
     6. minimizer.js
     7. equivalence.js
     8. main.js (file paling akhir) */


const ACTIONS = {
    // Tab 1
    'dfa-render': dfaRender,
    'dfa-example': dfaLoadExample,
    'dfa-clear': dfaClear,
    'dfa-test': dfaTest,

    // Tab 2
    'regex-build': regexBuild,
    'regex-ex1': () => loadRegexExample('(a|b)*abb'),
    'regex-ex2': () => loadRegexExample('(0|1)*0(0|1)'),
    'regex-ex3': () => loadRegexExample('a(b|c)+d?'),
    'regex-test': regexTest,

    // Tab 3
    'min-run': minimize,
    'min-example': minLoadExample,
    'min-clear': minClear,

    // Tab 4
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

const CHIP_CONFIG = [
    // Tab 1
    ['dfa-states', 'dfa-states-chips', ''],
    ['dfa-alphabet', 'dfa-alphabet-chips', 'warm'],
    ['dfa-accept', 'dfa-accept-chips', 'accept'],
    // Tab 3
    ['min-states', 'min-states-chips', ''],
    ['min-alphabet', 'min-alphabet-chips', 'warm'],
    ['min-accept', 'min-accept-chips', 'accept'],
    // Tab 4 (DFA #1)
    ['eq1-states', 'eq1-states-chips', ''],
    ['eq1-alphabet', 'eq1-alphabet-chips', 'warm'],
    ['eq1-accept', 'eq1-accept-chips', 'accept'],
    // Tab 4 (DFA #2)
    ['eq2-states', 'eq2-states-chips', ''],
    ['eq2-alphabet', 'eq2-alphabet-chips', 'warm'],
    ['eq2-accept', 'eq2-accept-chips', 'accept'],
];

//   BOOTSTRAP
window.addEventListener('DOMContentLoaded', () => {
    CHIP_CONFIG.forEach(([inputId, chipsId, kind]) => setupChips(inputId, chipsId, kind));
    setupTabs();
});