document.addEventListener('DOMContentLoaded', () => {
    // 1. ESTADO DE LA APLICACIÓN (ÚNICA FUENTE DE VERDAD)
    const appState = {
        pistas: [],
        luces: [],
        guion: "",
        cues: [],
        timelineLanes: [] // Se inicializará en cargarEstado
    };
    const audios = {};

    // 2. REFERENCIAS AL DOM
    const elements = {
        pistasList: document.getElementById('pistas-list'),
        lucesContainer: document.getElementById('luces-container'),
        timelineLanesContainer: document.getElementById('timeline-lanes-container'),
        textoEditor: document.querySelector("trix-editor"),
        trixInput: document.getElementById('trix-input'),
        fontSizeSlider: document.getElementById('font-size-slider'),
        fontSizeValue: document.getElementById('font-size-value'),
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
        btnAddLane: document.getElementById('btn-add-lane'),
        btnRemoveLane: document.getElementById('btn-remove-lane'),
        cancelModalButtons: document.querySelectorAll('.btn-cancel-modal'),
    };

    // 3. FUNCIONES DE RENDERIZADO
    function renderPistas() {
        elements.pistasList.innerHTML = '';
        appState.pistas.forEach(pista => {
            const li = document.createElement('li');
            li.dataset.id = pista.id;
            li.draggable = true;
            li.innerHTML = `
                <span class="drag-handle">::</span>
                <div class="pista-info">
                    <span class="pista-nombre" contenteditable="true">${pista.nombre}</span>
                    <input type="range" class="volume-slider" min="0" max="1" step="0.01" value="${audios[pista.id]?.volume ?? 1}">
                </div>
                <div class="pista-controles">
                    <button class="play-pause-btn">${audios[pista.id]?.paused ?? true ? '▶' : '⏸'}</button>
                    <button class="restart-btn">⟲</button>
                    <button class="delete-btn">🗑️</button>
                </div>
            `;
            elements.pistasList.appendChild(li);
        });
    }

    function renderLuces() {
        elements.lucesContainer.innerHTML = '';
        appState.luces.forEach(luz => {
            const btn = document.createElement('button');
            btn.textContent = luz.nombre;
            btn.dataset.nombre = luz.nombre;
            btn.draggable = true;
            if (luz.activa) btn.classList.add('active');
            elements.lucesContainer.appendChild(btn);
        });
    }

    function renderTimeline() {
        elements.timelineLanesContainer.innerHTML = '';
        const rightmostPoint = appState.cues.reduce((max, cue) => Math.max(max, cue.x + (cue.width || 150)), 0);
        const newMinWidth = Math.max(1500, rightmostPoint + 300);

        appState.timelineLanes.forEach(laneData => {
            const laneWrapper = document.createElement('div');
            laneWrapper.className = 'timeline-lane-wrapper';
            const laneName = document.createElement('div');
            laneName.className = 'lane-name';
            laneName.textContent = laneData.name;
            laneName.contentEditable = true;
            laneName.dataset.id = laneData.id;
            const lane = document.createElement('div');
            lane.className = 'timeline-lane';
            lane.dataset.id = laneData.id;
            lane.style.minWidth = `${newMinWidth}px`;
            laneWrapper.appendChild(laneName);
            laneWrapper.appendChild(lane);
            elements.timelineLanesContainer.appendChild(laneWrapper);
        });

        appState.cues.forEach(cue => {
            const laneIndex = appState.timelineLanes.findIndex(l => l.id === cue.laneId);
            const targetLane = elements.timelineLanesContainer.querySelectorAll('.timeline-lane')[laneIndex];
            if (!targetLane) return;
            const div = document.createElement('div');
            div.className = `timeline-item ${cue.type}`;
            if (cue.locked) div.classList.add('locked');
            div.dataset.id = cue.id;
            div.style.left = `${cue.x}px`;
            div.style.width = `${cue.width || 150}px`;
            let icon = '';
            if (cue.type === 'sound') icon = '🎵';
            if (cue.type === 'light') icon = '💡';
            if (cue.type === 'text') icon = '📝';
            if (cue.type === 'light' && cue.action === 'off') div.classList.add('off');
            div.innerHTML = `<span class="cue-icon">${icon}</span><span class="cue-label">${cue.label}</span><div class="resize-handle"></div><div class="cue-controls"><button class="lock-cue-btn">${cue.locked ? '🔒' : '🔓'}</button><button class="delete-cue-btn">X</button></div>`;
            targetLane.appendChild(div);
        });
    }

    // 4. LÓGICA DE LA APLICACIÓN

    // --- Gestión de Estado (Importar/Exportar/Cargar) ---
    async function cargarEstado(newState) {
        const defaultState = {
            pistas: [], luces: [], cues: [], guion: "",
            timelineLanes: [
                { id: `lane-${Date.now()}-1`, name: "Carril 1" },
                { id: `lane-${Date.now()}-2`, name: "Carril 2" },
                { id: `lane-${Date.now()}-3`, name: "Carril 3" },
            ]
        };
        const finalState = { ...defaultState, ...newState };

        appState.pistas.splice(0, appState.pistas.length, ...(finalState.pistas || []));
        appState.luces.splice(0, appState.luces.length, ...(finalState.luces || []));
        appState.cues.splice(0, appState.cues.length, ...(finalState.cues || []));
        appState.timelineLanes.splice(0, appState.timelineLanes.length, ...(finalState.timelineLanes || []));
        appState.guion = finalState.guion;

        Object.keys(audios).forEach(key => delete audios[key]);
        for (const pista of appState.pistas) { audios[pista.id] = new Audio(pista.ruta); }

        elements.textoEditor.editor.loadHTML(appState.guion);
        renderPistas();
        renderLuces();
        renderTimeline();
    }

    elements.btnExportar.addEventListener('click', async () => {
        appState.guion = elements.trixInput.value;
        const dataJSON = JSON.stringify(appState, null, 2);
        await window.electronAPI.saveProject(dataJSON);
    });

    elements.btnImportar.addEventListener('click', async () => {
        const result = await window.electronAPI.openProject();
        if (result.success && result.data) {
            try {
                const estadoCargado = JSON.parse(result.data);
                await cargarEstado(estadoCargado);
            } catch (error) {
                alert("El archivo de proyecto seleccionado no es válido o está corrupto.");
            }
        }
    });

    elements.btnLoadTexto.addEventListener('click', async () => {
        const content = await window.electronAPI.openTextFile();
        if (content !== null) {
            const htmlContent = `<pre>${content}</pre>`;
            elements.textoEditor.editor.loadHTML(htmlContent);
            appState.guion = htmlContent;
        }
    });

    // --- Lógica de Pistas ---
    elements.btnLoadPistas.addEventListener('click', async () => {
        const filePaths = await window.electronAPI.openAudioFiles();
        filePaths.forEach(path => {
            const id = `pista-${Date.now()}-${Math.random()}`;
            const nombre = path.split('\\').pop().split('/').pop();
            appState.pistas.push({ id, nombre, ruta: path });
            const audio = new Audio(path);
            audio.onpause = () => { renderPistas(); };
            audio.onplay = () => { renderPistas(); };
            audios[id] = audio;
        });
        renderPistas();
    });

    elements.pistasList.addEventListener('click', e => {
        const target = e.target;
        const li = target.closest('li');
        if (!li) return;
        const pistaId = li.dataset.id;
        const audio = audios[pistaId];
        if (!audio) return;

        if (target.classList.contains('play-pause-btn')) {
            if (audio.paused) audio.play();
            else audio.pause();
        } else if (target.classList.contains('restart-btn')) {
            audio.currentTime = 0;
            audio.pause();
        } else if (target.classList.contains('delete-btn')) {
            appState.pistas = appState.pistas.filter(p => p.id !== pistaId);
            delete audios[pistaId];
            renderPistas();
        }
    });

    elements.pistasList.addEventListener('input', e => {
        if (e.target.classList.contains('volume-slider')) {
            const pistaId = e.target.closest('li').dataset.id;
            if (audios[pistaId]) audios[pistaId].volume = e.target.value;
        }
    });

    elements.pistasList.addEventListener('focusout', e => {
        if (e.target.classList.contains('pista-nombre')) {
            const pistaId = e.target.closest('li').dataset.id;
            const pista = appState.pistas.find(p => p.id === pistaId);
            if (pista) pista.nombre = e.target.textContent;
        }
    });

    elements.pistasList.addEventListener('dragstart', e => {
        const li = e.target.closest('li');
        if (!li) return;
        e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'sound', id: li.dataset.id }));
    });

    // --- Lógica de Luces ---
    elements.lucesContainer.addEventListener('click', e => {
        if (e.target.tagName === 'BUTTON') {
            const luz = appState.luces.find(l => l.nombre === e.target.dataset.nombre);
            if (luz) {
                luz.activa = !luz.activa;
                renderLuces();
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

    // --- Lógica del Timeline ---
    function checkAndExpandTimeline(newX, laneElement) {
        if (!laneElement) return;
        const currentWidth = laneElement.scrollWidth;
        if (newX > currentWidth * 0.8) {
            const newWidth = currentWidth + 500;
            document.querySelectorAll('.timeline-lane').forEach(lane => {
                lane.style.minWidth = `${newWidth}px`;
            });
        }
    }

    let interaction = { type: null, target: null, id: null, isDragging: false, startX: 0, startY: 0, startWidth: 0, offsetX: 0, offsetY: 0 };

    elements.timelineLanesContainer.addEventListener('dragover', e => { e.preventDefault(); const targetLane = e.target.closest('.timeline-lane'); if (targetLane) { document.querySelectorAll('.timeline-lane').forEach(l => l.classList.remove('drag-over')); targetLane.classList.add('drag-over'); } });
    elements.timelineLanesContainer.addEventListener('dragleave', e => e.target.closest('.timeline-lane')?.classList.remove('drag-over'));
    elements.timelineLanesContainer.addEventListener('drop', e => { e.preventDefault(); const targetLane = e.target.closest('.timeline-lane'); if (!targetLane) return; targetLane.classList.remove('drag-over'); const data = JSON.parse(e.dataTransfer.getData('text/plain')); const rect = targetLane.getBoundingClientRect(); const x = e.clientX - rect.left + targetLane.parentElement.scrollLeft; let newCue = { id: `cue-${Date.now()}`, type: data.type, x: Math.max(0, x), laneId: targetLane.dataset.id, width: 150, locked: false }; if (data.type === 'sound') { const pista = appState.pistas.find(p => p.id === data.id); if (!pista) return; newCue.refId = pista.id; newCue.label = pista.nombre; } else if (data.type === 'light') { newCue.refId = data.nombre; newCue.action = data.action; newCue.label = `${data.action.toUpperCase()}: ${data.nombre}`; } appState.cues.push(newCue); checkAndExpandTimeline(newCue.x, targetLane); renderTimeline(); });
    elements.timelineLanesContainer.addEventListener('mousedown', e => { const cueItem = e.target.closest('.timeline-item'); if (!cueItem) return; const cue = appState.cues.find(c => c.id === cueItem.dataset.id); if (cue && cue.locked) return; if (e.target.classList.contains('resize-handle')) { e.preventDefault(); interaction.type = 'resize'; interaction.startWidth = cueItem.offsetWidth; } else if (e.target.closest('.cue-controls')) { return; } else { e.preventDefault(); interaction.type = 'move'; } interaction.target = cueItem; interaction.id = cueItem.dataset.id; interaction.startX = e.clientX; interaction.startY = e.clientY; interaction.offsetX = e.clientX - cueItem.getBoundingClientRect().left; interaction.offsetY = e.clientY - cueItem.getBoundingClientRect().top; interaction.isDragging = false; });
    window.addEventListener('mousemove', e => { if (!interaction.type) return; e.preventDefault(); if (!interaction.isDragging) { const dx = Math.abs(e.clientX - interaction.startX); const dy = Math.abs(e.clientY - interaction.startY); if (dx > 5 || dy > 5) { interaction.isDragging = true; if (interaction.type === 'move') { document.body.appendChild(interaction.target); interaction.target.style.zIndex = '2000'; } } } if (interaction.isDragging) { if (interaction.type === 'move') { interaction.target.style.left = `${e.clientX - interaction.offsetX}px`; interaction.target.style.top = `${e.clientY - interaction.offsetY}px`; } else if (interaction.type === 'resize') { const dx = e.clientX - interaction.startX; const newWidth = Math.max(40, interaction.startWidth + dx); interaction.target.style.width = `${newWidth}px`; } } });
    window.addEventListener('mouseup', e => { if (!interaction.type) return; const cue = appState.cues.find(c => c.id === interaction.id); if (interaction.isDragging) { if (interaction.type === 'move') { interaction.target.style.display = 'none'; const targetLane = document.elementFromPoint(e.clientX, e.clientY)?.closest('.timeline-lane'); interaction.target.style.display = ''; if (targetLane && cue) { const rect = targetLane.getBoundingClientRect(); const newX = e.clientX - rect.left + targetLane.parentElement.scrollLeft - interaction.offsetX; cue.x = Math.max(0, newX); cue.laneId = targetLane.dataset.id; checkAndExpandTimeline(cue.x, targetLane); } } else if (interaction.type === 'resize' && cue) { cue.width = parseFloat(interaction.target.style.width); } if (interaction.target.parentElement.isSameNode(document.body)) { interaction.target.remove(); } renderTimeline(); } else { if (cue && !cue.locked) { if (cue.type === 'light') { cue.action = cue.action === 'on' ? 'off' : 'on'; cue.label = `${cue.action.toUpperCase()}: ${cue.refId}`; renderTimeline(); } else if (cue.type === 'sound') { const audio = audios[cue.refId]; if (audio) { audio.currentTime = 0; audio.play(); } } } } interaction.type = null; });
    elements.timelineLanesContainer.addEventListener('click', e => { const cueItem = e.target.closest('.timeline-item'); if (!cueItem || interaction.isDragging) return; const cue = appState.cues.find(c => c.id === cueItem.dataset.id); if (!cue) return; let stateChanged = false; if (e.target.classList.contains('delete-cue-btn')) { appState.cues = appState.cues.filter(c => c.id !== cue.id); stateChanged = true; } else if (e.target.classList.contains('lock-cue-btn')) { cue.locked = !cue.locked; stateChanged = true; } if (stateChanged) { renderTimeline(); } });
    elements.timelineLanesContainer.addEventListener('focusout', e => { if (e.target.classList.contains('lane-name')) { const lane = appState.timelineLanes.find(l => l.id === e.target.dataset.id); if (lane) { lane.name = e.target.textContent; } } });
    elements.btnAddLane.addEventListener('click', () => { const newIndex = appState.timelineLanes.length + 1; appState.timelineLanes.push({ id: `lane-${Date.now()}`, name: `Carril ${newIndex}` }); renderTimeline(); });
    elements.btnRemoveLane.addEventListener('click', () => { if (appState.timelineLanes.length > 1) { const lastLane = appState.timelineLanes.pop(); appState.cues = appState.cues.filter(c => c.laneId !== lastLane.id); renderTimeline(); } });

    // --- Lógica de Modales ---
    elements.btnShowAddLightModal.addEventListener('click', () => { elements.inputNewLightName.value = ''; elements.modalAddLight.style.display = 'flex'; elements.inputNewLightName.focus(); });
    elements.btnSaveNewLight.addEventListener('click', () => { const nombreLuz = elements.inputNewLightName.value.trim(); if (nombreLuz && !appState.luces.some(l => l.nombre === nombreLuz)) { appState.luces.push({ nombre: nombreLuz, activa: false }); renderLuces(); } elements.modalAddLight.style.display = 'none'; });
    elements.btnShowAddTextCue.addEventListener('click', () => { elements.inputTextCueContent.value = ''; elements.modalAddTextCue.style.display = 'flex'; elements.inputTextCueContent.focus(); });
    elements.timelineLanesContainer.addEventListener('dblclick', e => { const cueItem = e.target.closest('.timeline-item.text'); if (cueItem) { const cue = appState.cues.find(c => c.id === cueItem.dataset.id); elements.inputTextCueContent.value = cue.label; elements.modalAddTextCue.style.display = 'flex'; } });
    elements.btnSaveTextCue.addEventListener('click', () => { const content = elements.inputTextCueContent.value.trim(); if (content && appState.timelineLanes.length > 0) { const firstLaneId = appState.timelineLanes[0].id; appState.cues.push({ id: `cue-${Date.now()}`, type: 'text', label: content, x: 20, laneId: firstLaneId, width: 150, locked: false }); renderTimeline(); } elements.modalAddTextCue.style.display = 'none'; });
    elements.cancelModalButtons.forEach(btn => { btn.addEventListener('click', () => { btn.closest('.modal-overlay').style.display = 'none'; }); });

    // --- Lógica del Guión ---
    elements.fontSizeSlider.addEventListener('input', (e) => {
        const newSize = `${e.target.value}px`;
        elements.textoEditor.style.fontSize = newSize;
        elements.fontSizeValue.textContent = newSize;
    });

    // 5. INICIALIZACIÓN
    cargarEstado({});
});