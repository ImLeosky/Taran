let editingTextCueId = null;
let pistaIdParaReenlazar = null;

export function initializeModals(state, elements, renderers) {
    // ---- MODAL AÑADIR LUZ ----
    elements.btnShowAddLightModal.addEventListener('click', () => {
        elements.inputNewLightName.value = '';
        elements.modalAddLight.style.display = 'flex';
        elements.inputNewLightName.focus();
    });

    elements.btnSaveNewLight.addEventListener('click', () => {
        const nombreLuz = elements.inputNewLightName.value.trim();
        if (nombreLuz && !state.luces.some(l => l.nombre === nombreLuz)) {
            state.luces.push({ nombre: nombreLuz, activa: false });
            renderers.renderLuces(state, elements);
        }
        elements.modalAddLight.style.display = 'none';
    });

    // ---- MODAL TEXTO CLAVE ----
    elements.btnShowAddTextCue.addEventListener('click', () => {
        editingTextCueId = null;
        elements.inputTextCueContent.value = '';
        elements.modalAddTextCue.style.display = 'flex';
        elements.inputTextCueContent.focus();
    });

    elements.timelineLanesContainer.addEventListener('dblclick', e => {
        const cueItem = e.target.closest('.timeline-item.text');
        if (cueItem) {
            editingTextCueId = cueItem.dataset.id;
            const cue = state.cues.find(c => c.id === editingTextCueId);
            elements.inputTextCueContent.value = cue.label;
            elements.modalAddTextCue.style.display = 'flex';
        }
    });

    elements.btnSaveTextCue.addEventListener('click', () => {
        const content = elements.inputTextCueContent.value.trim();
        if (editingTextCueId) {
            const cue = state.cues.find(c => c.id === editingTextCueId);
            if (cue) cue.label = content;
        } else if (content) {
            const newCue = {
                id: `cue-${Date.now()}`,
                type: 'text',
                label: content,
                x: 20,
                laneIndex: 0
            };
            state.cues.push(newCue);
        }
        renderers.renderTimeline(state, elements);
        elements.modalAddTextCue.style.display = 'none';
    }); 

    // --- Lógica para el modal de re-enlazar (sin cambios) ---
    window.openReenlazarModal = (pistaId) => {
        pistaIdParaReenlazar = pistaId;
        const pista = state.pistas.find(p => p.id === pistaId);
        if (pista) {
            elements.modalPistaNombre.textContent = pista.nombre;
            elements.modalPistaRuta.textContent = pista.ruta;
            elements.modalReenlazar.style.display = 'flex';
        }
    };

    // Listener unificado para todos los botones de cancelar
    elements.cancelModalButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal-overlay').style.display = 'none';
        });
    });
}