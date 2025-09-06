export function renderTimeline(state, elements) {
    elements.timelineLanesContainer.innerHTML = '';

    const rightmostPoint = state.cues.reduce((max, cue) => Math.max(max, cue.x + (cue.width || 150)), 0);
    const newMinWidth = Math.max(1500, rightmostPoint + 300);

    state.timelineLanes.forEach(laneData => {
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

    state.cues.forEach(cue => {
        const laneIndex = state.timelineLanes.findIndex(l => l.id === cue.laneId);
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

        div.innerHTML = `
            <span class="cue-icon">${icon}</span>
            <span class="cue-label">${cue.label}</span>
            <div class="resize-handle"></div>
            <div class="cue-controls">
                <button class="lock-cue-btn">${cue.locked ? '🔒' : '🔓'}</button>
                <button class="delete-cue-btn">X</button>
            </div>
        `;
        targetLane.appendChild(div);
    });
}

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

export function initializeTimeline(state, audioMap, elements, renderers) {
    // ---- Lógica para soltar elementos en los carriles (Drop Zone) ----
    elements.timelineLanesContainer.addEventListener('dragover', e => {
        e.preventDefault();
        const targetLane = e.target.closest('.timeline-lane');
        if (targetLane) {
            document.querySelectorAll('.timeline-lane').forEach(l => l.classList.remove('drag-over'));
            targetLane.classList.add('drag-over');
        }
    });

    elements.timelineLanesContainer.addEventListener('dragleave', e => {
        e.target.closest('.timeline-lane')?.classList.remove('drag-over');
    });

    elements.timelineLanesContainer.addEventListener('drop', e => {
        e.preventDefault();
        const targetLane = e.target.closest('.timeline-lane');
        if (!targetLane) return;
        targetLane.classList.remove('drag-over');

        const data = JSON.parse(e.dataTransfer.getData('text/plain'));
        const rect = targetLane.getBoundingClientRect();
        const x = e.clientX - rect.left + targetLane.parentElement.scrollLeft;

        let newCue = {
            id: `cue-${Date.now()}`,
            type: data.type,
            x: Math.max(0, x),
            laneId: targetLane.dataset.id,
            width: 150,
            locked: false
        };

        if (data.type === 'sound') {
            const pista = state.pistas.find(p => p.id === data.id);
            if (!pista) return;
            newCue.refId = pista.id;
            newCue.label = pista.nombre;
        } else if (data.type === 'light') {
            newCue.refId = data.nombre;
            newCue.action = data.action;
            newCue.label = `${data.action.toUpperCase()}: ${data.nombre}`;
        }
        state.cues.push(newCue);

        checkAndExpandTimeline(newCue.x, targetLane);
        renderTimeline(state, elements);
    });

    // ---- Lógica de Interacción con Cues (Click, Drag, Delete) - Reescrita ----
    let interaction = {
        type: null, // 'move', 'resize'
        target: null, // El elemento HTML del cue
        id: null,
        isDragging: false,
        startX: 0,
        startY: 0,
        startWidth: 0,
        offsetX: 0,
        offsetY: 0
    };

    elements.timelineLanesContainer.addEventListener('mousedown', e => {
        const cueItem = e.target.closest('.timeline-item');
        if (!cueItem) return;

        const cue = state.cues.find(c => c.id === cueItem.dataset.id);
        if (cue && cue.locked) return;

        if (e.target.classList.contains('resize-handle')) {
            e.preventDefault();
            interaction.type = 'resize';
            interaction.startWidth = cueItem.offsetWidth;
        } else if (e.target.closest('.cue-controls')) {
            // No iniciar ninguna interacción si se hace clic en los controles
            return;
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

    window.addEventListener('mousemove', e => {
        if (!interaction.type) return;
        e.preventDefault();

        if (!interaction.isDragging) {
            const dx = Math.abs(e.clientX - interaction.startX);
            const dy = Math.abs(e.clientY - interaction.startY);
            if (dx > 5 || dy > 5) {
                interaction.isDragging = true;
                if (interaction.type === 'move') {
                    document.body.appendChild(interaction.target);
                    interaction.target.style.zIndex = '2000';
                }
            }
        }

        if (interaction.isDragging) {
            if (interaction.type === 'move') {
                interaction.target.style.left = `${e.clientX - interaction.offsetX}px`;
                interaction.target.style.top = `${e.clientY - interaction.offsetY}px`;
            } else if (interaction.type === 'resize') {
                const dx = e.clientX - interaction.startX;
                const newWidth = Math.max(40, interaction.startWidth + dx);
                interaction.target.style.width = `${newWidth}px`;
            }
        }
    });

    window.addEventListener('mouseup', e => {
        if (!interaction.type) return;

        const cue = state.cues.find(c => c.id === interaction.id);

        if (interaction.isDragging) {
            if (interaction.type === 'move') {
                interaction.target.style.display = 'none';
                const targetLane = document.elementFromPoint(e.clientX, e.clientY)?.closest('.timeline-lane');
                interaction.target.style.display = '';
                if (targetLane && cue) {
                    const rect = targetLane.getBoundingClientRect();
                    const newX = e.clientX - rect.left + targetLane.parentElement.scrollLeft - interaction.offsetX;
                    cue.x = Math.max(0, newX);
                    cue.laneId = targetLane.dataset.id;
                    checkAndExpandTimeline(cue.x, targetLane);
                }
            } else if (interaction.type === 'resize' && cue) {
                cue.width = parseFloat(interaction.target.style.width);
            }
            if (interaction.target.parentElement.isSameNode(document.body)) {
                interaction.target.remove();
            }
            renderTimeline(state, elements);
        } else {
            // Si no hubo arrastre, se considera un clic en el cuerpo del cue
            if (cue && !cue.locked) {
                if (cue.type === 'light') {
                    cue.action = cue.action === 'on' ? 'off' : 'on';
                    cue.label = `${cue.action.toUpperCase()}: ${cue.refId}`;
                    renderTimeline(state, elements);
                } else if (cue.type === 'sound') {
                    const audio = audioMap[cue.refId];
                    if (audio) {
                        audio.currentTime = 0;
                        audio.play();
                    }
                }
            }
        }

        interaction.type = null;
    });

    elements.timelineLanesContainer.addEventListener('click', e => {
        const cueItem = e.target.closest('.timeline-item');
        if (!cueItem) return;
        const cue = state.cues.find(c => c.id === cueItem.dataset.id);
        if (!cue) return;

        if (e.target.classList.contains('delete-cue-btn')) {
            state.cues = state.cues.filter(c => c.id !== cue.id);
            renderTimeline(state, elements);
        } else if (e.target.classList.contains('lock-cue-btn')) {
            cue.locked = !cue.locked;
            renderTimeline(state, elements);
        }
    });

    elements.timelineLanesContainer.addEventListener('focusout', e => {
        if (e.target.classList.contains('lane-name')) {
            const lane = state.timelineLanes.find(l => l.id === e.target.dataset.id);
            if (lane) lane.name = e.target.textContent;
        }
    });

    elements.btnAddLane.addEventListener('click', () => {
        const newIndex = state.timelineLanes.length + 1;
        state.timelineLanes.push({ id: `lane-${Date.now()}`, name: `Carril ${newIndex}` });
        renderTimeline(state, elements);
    });

    elements.btnRemoveLane.addEventListener('click', () => {
        if (state.timelineLanes.length > 1) {
            const lastLane = state.timelineLanes.pop();
            state.cues = state.cues.filter(c => c.laneId !== lastLane.id);
            renderTimeline(state, elements);
        }
    });
}