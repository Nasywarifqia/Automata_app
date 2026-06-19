/**
 * Hubungkan  field input dengan container chip. Saat user menggunakan koma untuk memisahkan item, chip muncul
 *
 * @param {string} inputId  
 * @param {string} chipsId  
 * @param {string} kind     
 */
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