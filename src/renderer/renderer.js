import { appState, audios } from './modules/state.js';
import { initializePistas, renderPistas } from './modules/pistas.js';
import { initializeLuces, renderLuces } from './modules/luces.js';
import { initializeTimeline, renderTimeline } from './modules/timeline.js';
import { initializeModals } from './modules/modals.js';
import { initializeProyecto } from './modules/proyecto.js';

document.addEventListener('DOMContentLoaded', () => {
    const elements = {
        pistasList: document.getElementById('pistas-list'),
        lucesContainer: document.getElementById('luces-container'),
        timelineLanesContainer: document.getElementById('timeline-lanes-container'),
        textoEditor: document.getElementById('texto-editor'),
        btnLoadPistas: document.getElementById('btn-load-pistas'),
        btnLoadTexto: document.getElementById('btn-load-texto'),
        btnShowAddLightModal: document.getElementById('btn-show-add-light-modal'),
        btnShowAddTextCue: document.getElementById('btn-show-add-text-cue'),
        btnImportar: document.getElementById('btn-importar'),
        btnExportar: document.getElementById('btn-exportar'),
        modalAddLight: document.getElementById('modal-add-light'),
        inputNewLightName: document.getElementById('input-new-light-name'),
        btnSaveNewLight: document.getElementById('btn-save-new-light'),
        modalAddTextCue: document.getElementById('modal-add-text-cue'),
        inputTextCueContent: document.getElementById('input-text-cue-content'),
        btnSaveTextCue: document.getElementById('btn-save-text-cue'),
        modalReenlazar: document.getElementById('modal-reenlazar'),
        modalPistaNombre: document.getElementById('modal-pista-nombre'),
        modalPistaRuta: document.getElementById('modal-pista-ruta-original'),
        btnBuscarNuevoArchivo: document.getElementById('btn-buscar-nuevo-archivo'),
        cancelModalButtons: document.querySelectorAll('.btn-cancel-modal'),
        btnAddLane: document.getElementById('btn-add-lane'),
        btnRemoveLane: document.getElementById('btn-remove-lane'),
    };

    const renderers = { renderPistas, renderLuces, renderTimeline };

    initializePistas(appState, audios, elements, renderers);
    initializeLuces(appState, elements, renderers);
    initializeTimeline(appState, audios, elements, renderers);
    initializeModals(appState, elements, renderers);
    initializeProyecto(appState, audios, elements, renderers);

    renderTimeline(appState, elements);
});