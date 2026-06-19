/* ============================================================
   AUTOMATA APP — TAB 1: DFA SIMULATOR
   Test arbitrary strings against a user-defined DFA
   ============================================================ */

/**
 * Run the DFA on the input string and display trace + verdict.
 */
function dfaTest() {
  try {
    const dfa = buildDFAFromInputs('dfa');
    const input = document.getElementById('dfa-input').value;
    let cur = dfa.start;
    const trace = [cur];

    for (const ch of input) {
      if (!dfa.alphabet.includes(ch)) {
        showResult('dfa-result',
          `Simbol "${ch}" tidak ada di alfabet.\n\n<span class="badge bad">REJECTED</span>`, 'bad');
        return;
      }
      const nxt = dfa.delta[cur][ch];
      if (!nxt) {
        showResult('dfa-result',
          `Tidak ada transisi dari ${cur} dengan simbol "${ch}".\n\n<span class="badge bad">REJECTED</span>`, 'bad');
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

/**
 * Parse the form and render the DFA diagram + transition table.
 */
function dfaRender() {
  try {
    const dfa = buildDFAFromInputs('dfa');
    hideEmpty('dfa-empty');
    drawDFA('dfa-svg', dfa);

    const html = '<p class="sub-h" style="margin-top:18px">Tabel Transisi</p>' +
                 transitionTableHTML(dfa) +
                 '<div class="hint">→ start state &nbsp; · &nbsp; * accept state</div>';
    document.getElementById('dfa-table').innerHTML = html;
  } catch (e) {
    document.getElementById('dfa-table').innerHTML = `<div class="result bad">Error: ${e.message}</div>`;
  }
}

/**
 * Pre-fill the form with a DFA accepting strings ending with "01".
 */
function dfaLoadExample() {
  document.getElementById('dfa-states').value = 'q0, q1, q2';
  document.getElementById('dfa-alphabet').value = '0, 1';
  document.getElementById('dfa-start').value = 'q0';
  document.getElementById('dfa-accept').value = 'q2';
  document.getElementById('dfa-trans').value =
    'q0,0,q1\nq0,1,q0\nq1,0,q1\nq1,1,q2\nq2,0,q1\nq2,1,q0';
  document.getElementById('dfa-input').value = '0101';

  // Trigger chip rebuild
  ['dfa-states', 'dfa-alphabet', 'dfa-accept']
    .forEach(i => document.getElementById(i).dispatchEvent(new Event('input')));

  dfaRender();
}

/**
 * Reset all form fields and clear the diagram.
 */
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
