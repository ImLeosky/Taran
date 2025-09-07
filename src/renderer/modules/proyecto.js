export function initializeProyecto(state, audioMap, elements, renderers) {
    /**
     * Carga de forma segura un nuevo estado en la aplicación.
     * @param {object} newState El objeto de estado cargado desde un archivo JSON.
     */
    async function cargarEstado(newState) {
        // 1. Crear una estructura de estado por defecto para fusionar y evitar errores
        const defaultState = {
            pistas: [],
            luces: [],
            cues: [],
            guion: "",
            timelineLanes: [
                { id: `lane-${Date.now()}-1`, name: "Carril 1" },
                { id: `lane-${Date.now()}-2`, name: "Carril 2" },
                { id: `lane-${Date.now()}-3`, name: "Carril 3" },
            ]
        };

        // 2. Fusionar el estado cargado con el por defecto.
        const finalState = { ...defaultState, ...newState };

        // 3. Limpiar completamente el estado global actual
        state.pistas.length = 0;
        state.luces.length = 0;
        state.cues.length = 0;
        state.timelineLanes.length = 0;
        Object.keys(audioMap).forEach(key => delete audioMap[key]);

        // 4. Poblar el estado global con los datos validados
        finalState.pistas.forEach(p => state.pistas.push(p));
        finalState.luces.forEach(l => state.luces.push(l));

        // Retrocompatibilidad para cues
        finalState.cues.forEach(c => {
            c.width = c.width || 150;
            c.locked = c.locked || false;
            state.cues.push(c);
        });

        state.guion = finalState.guion;

        // Retrocompatibilidad para carriles
        if (typeof finalState.timelineLanes === 'number') {
            for (let i = 0; i < finalState.timelineLanes; i++) {
                state.timelineLanes.push({ id: `lane-${Date.now()}-${i}`, name: `Carril ${i + 1}` });
            }
        } else {
            finalState.timelineLanes.forEach(l => state.timelineLanes.push(l));
        }

        // 5. Reconstruir objetos Audio
        for (const pista of state.pistas) {
            const audio = new Audio(pista.ruta);
            audio.onpause = () => {
                const btn = elements.pistasList.querySelector(`[data-id="${pista.id}"] .play-pause-btn`);
                if (btn) btn.textContent = '▶';
            };
            audio.onplay = () => {
                const btn = elements.pistasList.querySelector(`[data-id="${pista.id}"] .play-pause-btn`);
                if (btn) btn.textContent = '⏸';
            };
            audioMap[pista.id] = audio;
        }

        // 6. Actualizar toda la UI con el nuevo estado
        elements.textoEditor.editor.loadHTML(state.guion); // Usar API de Trix para cargar
        renderers.renderPistas(state, audioMap, elements);
        renderers.renderLuces(state, elements);
        renderers.renderTimeline(state, elements);
    }

    elements.btnExportar.addEventListener('click', async () => {
        state.guion = elements.trixInput.value; // Guardar el contenido HTML de Trix
        const dataJSON = JSON.stringify(state, null, 2);
        await window.electronAPI.saveProject(dataJSON);
    });

    elements.btnImportar.addEventListener('click', async () => {
        const result = await window.electronAPI.openProject();
        if (result.success && result.data) {
            try {
                const estadoCargado = JSON.parse(result.data);
                await cargarEstado(estadoCargado);
            } catch (error) {
                console.error("Error al parsear el archivo del proyecto:", error);
                alert("El archivo de proyecto seleccionado no es válido o está corrupto.");
            }
        }
    });

    elements.btnLoadTexto.addEventListener('click', async () => {
        const content = await window.electronAPI.openTextFile();
        if (content !== null) {
            // Para Trix, es mejor tratar un .txt como preformateado para mantener saltos de línea
            const htmlContent = `<pre>${content}</pre>`;
            elements.textoEditor.editor.loadHTML(htmlContent);
            state.guion = htmlContent; // Actualizar el estado también
        }
    });
}