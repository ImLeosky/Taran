export function renderLuces(state, elements) {
    elements.lucesContainer.innerHTML = '';
    state.luces.forEach(luz => {
        const btn = document.createElement('button');
        btn.textContent = luz.nombre;
        btn.dataset.nombre = luz.nombre;
        btn.draggable = true;
        if (luz.activa) btn.classList.add('active');
        elements.lucesContainer.appendChild(btn);
    });
}

export function initializeLuces(state, elements, renderers) {
    elements.btnShowAddLightModal.addEventListener('click', () => {
        elements.modalAddLight.style.display = 'flex';
    });

    elements.lucesContainer.addEventListener('click', e => {
        if (e.target.tagName === 'BUTTON') {
            const luz = state.luces.find(l => l.nombre === e.target.dataset.nombre);
            if (luz) {
                luz.activa = !luz.activa;
                renderLuces(state, elements);
            }
        }
    });

    elements.lucesContainer.addEventListener('dragstart', e => {
        if (e.target.tagName === 'BUTTON') {
            const nombreLuz = e.target.dataset.nombre;
            const action = e.shiftKey ? 'off' : 'on';
            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'light', nombre: nombreLuz, action }));
        }
    });
}