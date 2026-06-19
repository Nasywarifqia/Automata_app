/**
 * Ubah string yang dipisahkan koma menjadi array yang sudah dihapus spasi di sekitarnya
 * @param {string} s - "q0, q1, q2" → ["q0", "q1", "q2"]
 */
function parseList(s) {
    return (s || '').split(',').map(x => x.trim()).filter(x => x.length);
}

/**
 * @returns {Array<{from, symbol, to}>}
 */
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

/**
 * buat DFA dari input form. validasi bahwa semua state/simbol konsisten
 * @param {string} prefix - "dfa", "min", "eq1", or "eq2"
 */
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

/**
 * Rrender hasil ke elemen target
 * @param {string} elId - target element ID
 * @param {string} msg  - HTML message (allowed)
 * @param {string} kind - 'ok' | 'bad' | 'info'
 */
function showResult(elId, msg, kind) {
    document.getElementById(elId).innerHTML = `<div class="result ${kind || 'info'}">${msg}</div>`;
}

function hideEmpty(id) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }

function showEmpty(id) { const e = document.getElementById(id); if (e) e.style.display = 'flex'; }

/**
 * hapus semua child dari elemen SVG
 */
function clearSVG(id) {
    const svg = document.getElementById(id);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
}

/**
 * render DFA dalam elemen SVG
 */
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