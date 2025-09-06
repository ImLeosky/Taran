export function renderPistas(state, audioMap, elements) {
    elements.pistasList.innerHTML = '';
    state.pistas.forEach(pista => {
        const li = document.createElement('li');
        li.dataset.id = pista.id;
        li.draggable = true;
        window.electronAPI.pathExists(pista.ruta).then(existe => {
            if (!existe) li.classList.add('pista-rota');
        });
        li.innerHTML = `
            <span class="drag-handle">::</span>
            <div class="pista-info">
                <span class="pista-nombre" contenteditable="true">${pista.nombre}</span>
                <input type="range" class="volume-slider" min="0" max="1" step="0.01" value="${audioMap[pista.id]?.volume ?? 1}">
            </div>
            <div class="pista-controles">
                <button class="play-pause-btn">${audioMap[pista.id]?.paused ?? true ? '▶' : '⏸'}</button>
                <button class="restart-btn">⟲</button>
                <button class="delete-btn">🗑️</button>
            </div>
        `;
        elements.pistasList.appendChild(li);
    });
}

async function addPista(state, audioMap, ruta, renderers, elements) {
    const id = `pista-${Date.now()}-${Math.random()}`;
    const nombre = ruta.split('\\').pop().split('/').pop();
    state.pistas.push({ id, nombre, ruta });
    const audio = new Audio(ruta);
    audio.onpause = () => {
        const btn = elements.pistasList.querySelector(`[data-id="${id}"] .play-pause-btn`);
        if (btn) btn.textContent = '▶';
    };
    audio.onplay = () => {
        const btn = elements.pistasList.querySelector(`[data-id="${id}"] .play-pause-btn`);
        if (btn) btn.textContent = '⏸';
    };
    audioMap[id] = audio;
    renderPistas(state, audioMap, elements);
}

export function initializePistas(state, audioMap, elements, renderers) {
    elements.btnLoadPistas.addEventListener('click', async () => {
        const filePaths = await window.electronAPI.openAudioFiles();
        for (const path of filePaths) {
            await addPista(state, audioMap, path, renderers, elements);
        }
    });

    elements.pistasList.addEventListener('click', e => {
        const target = e.target;
        const li = target.closest('li');
        if (!li) return;
        const pistaId = li.dataset.id;
        const audio = audioMap[pistaId];

        if (target.classList.contains('play-pause-btn')) {
            if (audio.paused) audio.play();
            else audio.pause();
        } else if (target.classList.contains('restart-btn')) {
            audio.currentTime = 0;
            audio.pause();
        } else if (target.classList.contains('delete-btn')) {
            state.pistas = state.pistas.filter(p => p.id !== pistaId);
            delete audioMap[pistaId];
            renderPistas(state, audioMap, elements);
        } else if (li.classList.contains('pista-rota')) {
            // Esta función es del módulo de modales, pero la llamamos desde aquí
            window.openReenlazarModal(pistaId);
        }
    });

    elements.pistasList.addEventListener('input', e => {
        if (e.target.classList.contains('volume-slider')) {
            const pistaId = e.target.closest('li').dataset.id;
            audioMap[pistaId].volume = e.target.value;
        }
    });

    elements.pistasList.addEventListener('focusout', e => {
        if (e.target.classList.contains('pista-nombre')) {
            const pistaId = e.target.closest('li').dataset.id;
            const pista = state.pistas.find(p => p.id === pistaId);
            if (pista) pista.nombre = e.target.textContent;
        }
    });

    let draggedPistaId = null;
    elements.pistasList.addEventListener('dragstart', e => {
        const li = e.target.closest('li');
        if (!li) return;
        draggedPistaId = li.dataset.id;
        e.dataTransfer.setData('text/plain', JSON.stringify({type: 'sound', id: draggedPistaId}));
        setTimeout(() => li.classList.add('dragging'), 0);
    });

    elements.pistasList.addEventListener('dragend', e => e.target.closest('li')?.classList.remove('dragging'));
    
    elements.pistasList.addEventListener('dragover', e => {
        e.preventDefault();
        const targetLi = e.target.closest('li');
        if (!targetLi || targetLi.dataset.id === draggedPistaId) return;
        const rect = targetLi.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        const draggedItem = elements.pistasList.querySelector(`[data-id="${draggedPistaId}"]`);
        if (after) targetLi.parentNode.insertBefore(draggedItem, targetLi.nextSibling);
        else targetLi.parentNode.insertBefore(draggedItem, targetLi);
    });

    elements.pistasList.addEventListener('drop', e => {
        e.preventDefault();
        const newOrderIds = [...elements.pistasList.querySelectorAll('li')].map(li => li.dataset.id);
        state.pistas.sort((a, b) => newOrderIds.indexOf(a.id) - newOrderIds.indexOf(b.id));
    });
}