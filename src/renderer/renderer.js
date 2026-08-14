import { initializeProyecto } from './modules/proyecto.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. ESTADO DE LA APLICACIÓN (ÚNICA FUENTE DE VERDAD)
    const appState = {
        pistas: [],
        luces: [],
        guion: "",
        cues: [],
        timelineLanes: [], // Se inicializará en cargarEstado
        markedX: null,
        markedLaneId: null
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
        btnReconnectPistas: document.getElementById('btn-reconnect-pistas'),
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
    function formatTime(seconds) {
        if (isNaN(seconds) || seconds === Infinity) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function setupAudioEvents(audio, pistaId) {
        audio.onpause = () => { renderPistas(); renderTimeline(); };
        audio.onplay = () => { renderPistas(); renderTimeline(); };
        audio.onended = () => { renderPistas(); renderTimeline(); };
        audio.onloadedmetadata = () => {
            const li = elements.pistasList.querySelector(`[data-id="${pistaId}"]`);
            if (li) {
                const totalTimeSpan = li.querySelector('.total-time');
                if (totalTimeSpan) totalTimeSpan.textContent = formatTime(audio.duration);
            }
        };
        audio.ontimeupdate = () => {
            const li = elements.pistasList.querySelector(`[data-id="${pistaId}"]`);
            if (li) {
                const progressInput = li.querySelector('.progress-bar');
                const currentTimeSpan = li.querySelector('.current-time');
                const totalTimeSpan = li.querySelector('.total-time');
                
                if (progressInput && !progressInput.classList.contains('seeking')) {
                    const percent = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
                    progressInput.value = percent;
                }
                if (currentTimeSpan) {
                    currentTimeSpan.textContent = formatTime(audio.currentTime);
                }
                if (totalTimeSpan && audio.duration && totalTimeSpan.textContent === '0:00') {
                    totalTimeSpan.textContent = formatTime(audio.duration);
                }
            }
        };
    }

    function renderPistas() {
        elements.pistasList.innerHTML = '';
        appState.pistas.forEach(pista => {
            const li = document.createElement('li');
            li.dataset.id = pista.id;
            li.draggable = false; // Se vuelve draggable dinámicamente al presionar el handle
            if (pista.noEncontrado) {
                li.classList.add('broken-track');
            }
            // Añadir clase playing si el audio se está reproduciendo actualmente
            if (audios[pista.id] && !audios[pista.id].paused && !audios[pista.id].ended) {
                li.classList.add('playing');
            }
            li.innerHTML = `
                <span class="drag-handle">::</span>
                <div class="pista-info">
                    <span class="pista-nombre" contenteditable="true">${pista.nombre}</span>
                    ${pista.noEncontrado ? '<span class="warning-tag" title="Archivo no encontrado en la ruta original">⚠️ No encontrado</span>' : ''}
                    
                    ${!pista.noEncontrado ? `
                    <div class="progress-container">
                        <span class="current-time">${formatTime(audios[pista.id]?.currentTime ?? 0)}</span>
                        <input type="range" class="progress-bar" min="0" max="100" step="0.1" value="${audios[pista.id]?.duration ? (audios[pista.id].currentTime / audios[pista.id].duration) * 100 : 0}">
                        <span class="total-time">${formatTime(audios[pista.id]?.duration ?? 0)}</span>
                    </div>
                    ` : ''}
                    
                    <input type="range" class="volume-slider" min="0" max="1" step="0.01" value="${audios[pista.id]?.volume ?? 1}">
                </div>
                <div class="pista-controles">
                    ${pista.noEncontrado ? '<button class="locate-btn" title="Buscar archivo manualmente">🔍</button>' : ''}
                    <button class="play-pause-btn" ${pista.noEncontrado ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>${audios[pista.id]?.paused ?? true ? '▶' : '⏸'}</button>
                    <button class="restart-btn" ${pista.noEncontrado ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>⟲</button>
                    <button class="delete-btn" title="Eliminar pista"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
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
            if (cue.type === 'sound') {
                icon = '🎵';
                // Resaltar visualmente si la pista de sonido asociada se está reproduciendo
                const audio = audios[cue.refId];
                if (audio && !audio.paused && !audio.ended) {
                    div.classList.add('playing');
                }
            }
            if (cue.type === 'light') icon = '💡';
            if (cue.type === 'text') {
                icon = '📝';
                // Añadir color de fondo personalizado para el texto clave
                div.classList.add(`color-${cue.color || 'cyan'}`);
            }
            if (cue.type === 'light' && cue.action === 'off') div.classList.add('off');
            div.innerHTML = `<span class="cue-icon">${icon}</span><span class="cue-label">${cue.label}</span><div class="resize-handle"></div><div class="cue-controls"><button class="lock-cue-btn">${cue.locked ? '🔒' : '🔓'}</button><button class="delete-cue-btn">X</button></div>`;
            targetLane.appendChild(div);
        });

        // Dibujar el marcador de posición visual si está activo
        if (appState.markedX !== null) {
            const marker = document.createElement('div');
            marker.id = 'timeline-marker';
            marker.style.left = `${appState.markedX}px`;
            marker.style.opacity = '1';
            elements.timelineLanesContainer.appendChild(marker);
        }
    }

    // 4. LÓGICA DE LA APLICACIÓN

    // --- Gestión de Estado (Importar/Exportar/Cargar vía Módulo) ---
    const { cargarEstado } = initializeProyecto(appState, audios, elements, {
        renderPistas,
        renderLuces,
        renderTimeline,
        setupAudioEvents
    });

    // --- Lógica de Pistas ---
    elements.btnLoadPistas.addEventListener('click', async () => {
        const filePaths = await window.electronAPI.openAudioFiles();
        filePaths.forEach(path => {
            const id = `pista-${Date.now()}-${Math.random()}`;
            const nombre = path.split('\\').pop().split('/').pop();
            appState.pistas.push({ id, nombre, ruta: path });
            const audio = new Audio(path);
            setupAudioEvents(audio, id);
            audios[id] = audio;
        });
        renderPistas();
    });

    // --- Reenlazar Pistas desde Carpeta ---
    elements.btnReconnectPistas.addEventListener('click', async () => {
        if (appState.pistas.length === 0) {
            alert("No hay pistas cargadas en el proyecto para reenlazar.");
            return;
        }

        const selectedDir = await window.electronAPI.openDirectory();
        if (!selectedDir) return;

        const scannedFiles = await window.electronAPI.scanDirectory(selectedDir);
        if (scannedFiles.length === 0) {
            alert("La carpeta seleccionada está vacía o no se pudo leer.");
            return;
        }

        let totalReconnected = 0;

        appState.pistas.forEach(pista => {
            // Extraer nombre de archivo original de la ruta guardada
            const originalFileName = pista.ruta.split('\\').pop().split('/').pop().toLowerCase();
            
            // Buscar coincidencia exacta por nombre de archivo (case-insensitive)
            const matchedFile = scannedFiles.find(file => file.name.toLowerCase() === originalFileName);

            if (matchedFile) {
                // Detener el objeto de audio previo si existiera y estuviera activo
                if (audios[pista.id]) {
                    audios[pista.id].pause();
                }
                
                // Actualizar la ruta
                pista.ruta = matchedFile.path;
                pista.noEncontrado = false;
                
                // Reconstruir el objeto de audio apuntando a la nueva ruta
                const audio = new Audio(pista.ruta);
                setupAudioEvents(audio, pista.id);
                audios[pista.id] = audio;
                
                totalReconnected++;
            }
        });

        renderPistas();
        alert(`Búsqueda finalizada.\n\nSe han reenlazado con éxito ${totalReconnected} de ${appState.pistas.length} pistas de sonido.`);
    });

    elements.pistasList.addEventListener('click', async e => {
        const target = e.target;
        const li = target.closest('li');
        if (!li) return;
        const pistaId = li.dataset.id;
        const pista = appState.pistas.find(p => p.id === pistaId);
        if (!pista) return;

        if (target.classList.contains('locate-btn')) {
            const selectedPath = await window.electronAPI.openSingleAudioFile();
            if (selectedPath) {
                if (audios[pistaId]) {
                    audios[pistaId].pause();
                }
                pista.ruta = selectedPath;
                pista.noEncontrado = false;
                
                const audio = new Audio(pista.ruta);
                setupAudioEvents(audio, pistaId);
                audios[pistaId] = audio;
                
                renderPistas();
            }
        } else if (target.classList.contains('play-pause-btn')) {
            const audio = audios[pistaId];
            if (!audio || pista.noEncontrado) return;
            if (audio.paused) audio.play();
            else audio.pause();
        } else if (target.classList.contains('restart-btn')) {
            const audio = audios[pistaId];
            if (!audio || pista.noEncontrado) return;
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
        } else if (e.target.classList.contains('progress-bar')) {
            const pistaId = e.target.closest('li').dataset.id;
            const audio = audios[pistaId];
            if (audio && audio.duration) {
                e.target.classList.add('seeking');
                const newTime = (e.target.value / 100) * audio.duration;
                audio.currentTime = newTime;
                
                const currentTimeSpan = e.target.closest('li').querySelector('.current-time');
                if (currentTimeSpan) currentTimeSpan.textContent = formatTime(newTime);
            }
        }
    });

    elements.pistasList.addEventListener('change', e => {
        if (e.target.classList.contains('progress-bar')) {
            e.target.classList.remove('seeking');
        }
    });

    // --- Lógica del Draggable Dinámico para Solucionar Deslizador de Volumen ---
    elements.pistasList.addEventListener('mousedown', e => {
        if (e.target.classList.contains('drag-handle')) {
            e.target.closest('li').draggable = true;
        }
    });

    elements.pistasList.addEventListener('mouseup', e => {
        const li = e.target.closest('li');
        if (li) {
            li.draggable = false;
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
        li.classList.add('dragging');
        e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'sound', id: li.dataset.id }));
    });

    elements.pistasList.addEventListener('dragend', e => {
        const li = e.target.closest('li');
        if (li) {
            li.classList.remove('dragging');
        }
        
        // Re-sincronizar el orden de appState.pistas basado en el orden del DOM
        const newOrderedIds = [...elements.pistasList.querySelectorAll('li')].map(item => item.dataset.id);
        const reorderedPistas = [];
        newOrderedIds.forEach(id => {
            const pista = appState.pistas.find(p => p.id === id);
            if (pista) reorderedPistas.push(pista);
        });
        appState.pistas.splice(0, appState.pistas.length, ...reorderedPistas);
    });

    elements.pistasList.addEventListener('dragover', e => {
        e.preventDefault();
        const draggingItem = elements.pistasList.querySelector('.dragging');
        if (!draggingItem) return;

        // Evitar que la lista se reordene si el usuario arrastra la pista hacia la derecha (hacia el timeline)
        const rect = elements.pistasList.getBoundingClientRect();
        if (e.clientX > rect.right - 30) {
            return;
        }

        const siblings = [...elements.pistasList.querySelectorAll('li:not(.dragging)')];
        const nextSibling = siblings.find(sibling => {
            return e.clientY <= sibling.getBoundingClientRect().top + sibling.offsetHeight / 2;
        });

        elements.pistasList.insertBefore(draggingItem, nextSibling);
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
    let editingCueId = null;

    elements.timelineLanesContainer.addEventListener('dragover', e => { e.preventDefault(); const targetLane = e.target.closest('.timeline-lane'); if (targetLane) { document.querySelectorAll('.timeline-lane').forEach(l => l.classList.remove('drag-over')); targetLane.classList.add('drag-over'); } });
    elements.timelineLanesContainer.addEventListener('dragleave', e => e.target.closest('.timeline-lane')?.classList.remove('drag-over'));
    elements.timelineLanesContainer.addEventListener('drop', e => { e.preventDefault(); const targetLane = e.target.closest('.timeline-lane'); if (!targetLane) return; targetLane.classList.remove('drag-over'); const data = JSON.parse(e.dataTransfer.getData('text/plain')); const rect = targetLane.getBoundingClientRect(); const x = e.clientX - rect.left + targetLane.parentElement.scrollLeft; let newCue = { id: `cue-${Date.now()}`, type: data.type, x: Math.max(0, x), laneId: targetLane.dataset.id, width: 150, locked: false }; if (data.type === 'sound') { const pista = appState.pistas.find(p => p.id === data.id); if (!pista) return; newCue.refId = pista.id; newCue.label = pista.nombre; } else if (data.type === 'light') { newCue.refId = data.nombre; newCue.action = data.action; newCue.label = `${data.action.toUpperCase()}: ${data.nombre}`; } appState.cues.push(newCue); checkAndExpandTimeline(newCue.x, targetLane); renderTimeline(); });
    elements.timelineLanesContainer.addEventListener('mousedown', e => { 
        const cueItem = e.target.closest('.timeline-item'); 
        if (!cueItem) return; 

        // 1. Si se hace click en bloquear o eliminar, procesar la acción de forma inmediata en mousedown
        const deleteBtn = e.target.closest('.delete-cue-btn');
        const lockBtn = e.target.closest('.lock-cue-btn');

        if (deleteBtn || lockBtn) {
            e.preventDefault();
            e.stopPropagation();
            const cue = appState.cues.find(c => c.id === cueItem.dataset.id);
            if (cue) {
                if (deleteBtn) {
                    appState.cues = appState.cues.filter(c => c.id !== cue.id);
                } else if (lockBtn) {
                    cue.locked = !cue.locked;
                }
                renderTimeline();
            }
            return;
        }

        const cue = appState.cues.find(c => c.id === cueItem.dataset.id); 
        if (cue && cue.locked) return; 

        if (e.target.classList.contains('resize-handle')) { 
            e.preventDefault(); 
            interaction.type = 'resize'; 
            interaction.startWidth = cueItem.offsetWidth; 
        } else { 
            e.preventDefault(); 
            interaction.type = 'move'; 
        } 
        interaction.target = cueItem; 
        interaction.id = cueItem.dataset.id; 
        interaction.startX = e.clientX; 
        interaction.startY = e.clientY; 
        interaction.offsetX = e.clientX - cueItem.getBoundingClientRect().left; 
        interaction.offsetY = e.clientY - cueItem.getBoundingClientRect().top; 
        interaction.isDragging = false; 
    });
    window.addEventListener('mousemove', e => { if (!interaction.type) return; e.preventDefault(); if (!interaction.isDragging) { const dx = Math.abs(e.clientX - interaction.startX); const dy = Math.abs(e.clientY - interaction.startY); if (dx > 5 || dy > 5) { interaction.isDragging = true; if (interaction.type === 'move') { document.body.appendChild(interaction.target); interaction.target.style.zIndex = '2000'; } } } if (interaction.isDragging) { if (interaction.type === 'move') { interaction.target.style.left = `${e.clientX - interaction.offsetX}px`; interaction.target.style.top = `${e.clientY - interaction.offsetY}px`; } else if (interaction.type === 'resize') { const dx = e.clientX - interaction.startX; const newWidth = Math.max(40, interaction.startWidth + dx); interaction.target.style.width = `${newWidth}px`; } } });
    window.addEventListener('mouseup', e => { if (!interaction.type) return; const cue = appState.cues.find(c => c.id === interaction.id); if (interaction.isDragging) { if (interaction.type === 'move') { interaction.target.style.display = 'none'; const targetLane = document.elementFromPoint(e.clientX, e.clientY)?.closest('.timeline-lane'); interaction.target.style.display = ''; if (targetLane && cue) { const rect = targetLane.getBoundingClientRect(); const newX = e.clientX - rect.left + targetLane.parentElement.scrollLeft - interaction.offsetX; cue.x = Math.max(0, newX); cue.laneId = targetLane.dataset.id; checkAndExpandTimeline(cue.x, targetLane); } } else if (interaction.type === 'resize' && cue) { cue.width = parseFloat(interaction.target.style.width); } if (interaction.target.parentElement.isSameNode(document.body)) { interaction.target.remove(); } renderTimeline(); } else { if (cue && !cue.locked) { if (cue.type === 'light') { cue.action = cue.action === 'on' ? 'off' : 'on'; cue.label = `${cue.action.toUpperCase()}: ${cue.refId}`; renderTimeline(); } else if (cue.type === 'sound') { const audio = audios[cue.refId]; if (audio) { audio.currentTime = 0; audio.play(); } } } } interaction.type = null; });
    
    elements.timelineLanesContainer.addEventListener('click', e => { 
        const cueItem = e.target.closest('.timeline-item'); 
        if (interaction.isDragging) return; 

        if (cueItem) {
            // Se maneja bloquear y eliminar de inmediato en mousedown para evitar conflictos de clicks cancelados por arrastres
        } else {
            // El usuario hizo clic en un espacio vacío dentro de un carril del timeline
            const targetLane = e.target.closest('.timeline-lane');
            if (targetLane) {
                const rect = targetLane.getBoundingClientRect();
                const clickedX = e.clientX - rect.left + targetLane.parentElement.scrollLeft;
                
                // Guardar la coordenada y carril marcados
                appState.markedX = Math.max(0, clickedX);
                appState.markedLaneId = targetLane.dataset.id;
                
                // Redibujar para mostrar la línea vertical del marcador
                renderTimeline();
            }
        }
    });
    
    elements.timelineLanesContainer.addEventListener('focusout', e => { if (e.target.classList.contains('lane-name')) { const lane = appState.timelineLanes.find(l => l.id === e.target.dataset.id); if (lane) { lane.name = e.target.textContent; } } });
    elements.btnAddLane.addEventListener('click', () => { const newIndex = appState.timelineLanes.length + 1; appState.timelineLanes.push({ id: `lane-${Date.now()}`, name: `Carril ${newIndex}` }); renderTimeline(); });
    elements.btnRemoveLane.addEventListener('click', () => { if (appState.timelineLanes.length > 1) { const lastLane = appState.timelineLanes.pop(); appState.cues = appState.cues.filter(c => c.laneId !== lastLane.id); renderTimeline(); } });

    // --- Lógica de Modales ---
    elements.btnShowAddLightModal.addEventListener('click', () => { elements.inputNewLightName.value = ''; elements.modalAddLight.style.display = 'flex'; elements.inputNewLightName.focus(); });
    elements.btnSaveNewLight.addEventListener('click', () => { const nombreLuz = elements.inputNewLightName.value.trim(); if (nombreLuz && !appState.luces.some(l => l.nombre === nombreLuz)) { appState.luces.push({ nombre: nombreLuz, activa: false }); renderLuces(); } elements.modalAddLight.style.display = 'none'; });
    
    elements.btnShowAddTextCue.addEventListener('click', () => { 
        editingCueId = null;
        elements.inputTextCueContent.value = ''; 
        
        // Resetear al color por defecto (cyan)
        const defaultRadio = document.querySelector('input[name="text-cue-color"][value="cyan"]');
        if (defaultRadio) defaultRadio.checked = true;

        elements.modalAddTextCue.style.display = 'flex'; 
        elements.inputTextCueContent.focus(); 
    });
    
    elements.timelineLanesContainer.addEventListener('dblclick', e => { 
        const cueItem = e.target.closest('.timeline-item.text'); 
        if (cueItem) { 
            const cue = appState.cues.find(c => c.id === cueItem.dataset.id); 
            if (!cue) return;

            editingCueId = cue.id;
            elements.inputTextCueContent.value = cue.label; 
            
            // Cargar el color actual en los selectores
            const currentColor = cue.color || 'cyan';
            const radio = document.querySelector(`input[name="text-cue-color"][value="${currentColor}"]`);
            if (radio) radio.checked = true;

            elements.modalAddTextCue.style.display = 'flex'; 
            elements.inputTextCueContent.focus();
        } 
    });
    
    elements.btnSaveTextCue.addEventListener('click', () => { 
        const content = elements.inputTextCueContent.value.trim(); 
        if (content) {
            const selectedColorRadio = document.querySelector('input[name="text-cue-color"]:checked');
            const selectedColor = selectedColorRadio ? selectedColorRadio.value : 'cyan';

            if (editingCueId !== null) {
                // Editar texto clave existente
                const cue = appState.cues.find(c => c.id === editingCueId);
                if (cue) {
                    cue.label = content;
                    cue.color = selectedColor;
                }
                editingCueId = null;
            } else if (appState.timelineLanes.length > 0) {
                // Crear nuevo texto clave
                // Usar las coordenadas marcadas por el usuario, o en su defecto los valores por defecto
                const laneId = appState.markedLaneId !== null ? appState.markedLaneId : appState.timelineLanes[0].id;
                const x = appState.markedX !== null ? appState.markedX : 20;

                appState.cues.push({ 
                    id: `cue-${Date.now()}`, 
                    type: 'text', 
                    label: content, 
                    x: x, 
                    laneId: laneId, 
                    width: 150, 
                    locked: false,
                    color: selectedColor
                });

                // Resetear marcador para que no quede fijo tras añadir la pista
                appState.markedX = null;
                appState.markedLaneId = null;
            }
            renderTimeline(); 
        } 
        elements.modalAddTextCue.style.display = 'none'; 
    });
    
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