export function initializeProyecto(state, audioMap, elements, renderers) {
    /**
     * Carga de forma segura un nuevo estado en la aplicación.
     * Esta función es crítica y ha sido reescrita para ser robusta.
     * @param {object} newState El objeto de estado cargado desde un archivo JSON.
     */
    async function cargarEstado(newState) {
        // 1. Limpiar completamente el estado actual
        state.pistas.length = 0;
        state.luces.length = 0;
        state.cues.length = 0;
        state.timelineLanes.length = 0;
        Object.keys(audioMap).forEach(key => delete audioMap[key]);

        // 2. Poblar el estado con los nuevos datos, proveyendo valores por defecto para evitar errores
        if (newState.pistas) newState.pistas.forEach(p => state.pistas.push(p));
        if (newState.luces) newState.luces.forEach(l => state.luces.push(l));
        
        // Retrocompatibilidad para cues antiguos que no tenían width o locked
        if (newState.cues) {
            newState.cues.forEach(c => {
                c.width = c.width || 150;
                c.locked = c.locked || false;
                state.cues.push(c);
            });
        }
        
        state.guion = newState.guion || "";

        // Retrocompatibilidad para proyectos que guardaban los carriles como un número
        if (typeof newState.timelineLanes === 'number') {
            for (let i = 0; i < newState.timelineLanes; i++) {
                state.timelineLanes.push({ id: `lane-${Date.now()}-${i}`, name: `Carril ${i + 1}` });
            }
        } else if (newState.timelineLanes && Array.isArray(newState.timelineLanes)) {
            newState.timelineLanes.forEach(l => state.timelineLanes.push(l));
        } else {
             // Default si la propiedad no existe en el archivo
            for (let i = 0; i < 3; i++) {
                state.timelineLanes.push({ id: `lane-${Date.now()}-${i}`, name: `Carril ${i + 1}` });
            }
        }

        // 3. Reconstruir objetos complejos como los elementos de Audio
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

        // 4. Actualizar toda la UI con el nuevo estado
        elements.textoEditor.value = state.guion;
        renderers.renderPistas(state, audioMap, elements);
        renderers.renderLuces(state, elements);
        renderers.renderTimeline(state, elements);
    }

    // Listener para el botón de exportar
    elements.btnExportar.addEventListener('click', async () => {
        state.guion = elements.textoEditor.value; // Asegurarse de que el guión actual se guarde
        const dataJSON = JSON.stringify(state, null, 2); // 'null, 2' formatea el JSON para que sea legible
        const result = await window.electronAPI.saveProject(dataJSON);
        if (result.success) {
            console.log("Proyecto guardado en:", result.path);
        }
    });

    // Listener para el botón de importar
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

    // Listener para el botón de cargar guión
    elements.btnLoadTexto.addEventListener('click', async () => {
        const content = await window.electronAPI.openTextFile();
        if (content !== null) {
            elements.textoEditor.value = content;
            state.guion = content; // Actualizar el estado también
        }
    });
}