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
            // Verificar si el archivo existe en el sistema local
            const existe = await window.electronAPI.pathExists(pista.ruta);
            pista.noEncontrado = !existe;

            const audio = new Audio(pista.ruta);
            if (renderers.setupAudioEvents) {
                renderers.setupAudioEvents(audio, pista.id);
            } else {
                audio.onpause = () => {
                    const btn = elements.pistasList.querySelector(`[data-id="${pista.id}"] .play-pause-btn`);
                    if (btn) btn.textContent = '▶';
                };
                audio.onplay = () => {
                    const btn = elements.pistasList.querySelector(`[data-id="${pista.id}"] .play-pause-btn`);
                    if (btn) btn.textContent = '⏸';
                };
            }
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

    function parseMarkdown(md) {
        let html = md.replace(/\r\n/g, '\n');

        // Títulos: # Título -> <h1>Título</h1>
        html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');
        html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');

        // Negrita: **texto** o __texto__ -> <strong>texto</strong>
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

        // Cursiva: *texto* o _texto_ -> <em>texto</em>
        html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

        // Convertir cada línea en divs para Trix
        html = html.split('\n').map(line => {
            const trimmed = line.trim();
            if (trimmed === '') return '<div><br></div>';
            if (/^<(h1|h2|h3)/.test(trimmed)) return trimmed;
            return `<div>${trimmed}</div>`;
        }).join('');

        return html;
    }

    elements.btnLoadTexto.addEventListener('click', async () => {
        const result = await window.electronAPI.openTextFile();
        if (result && result.success) {
            const { content, filePath } = result;
            const extension = filePath.split('.').pop().toLowerCase();
            
            let htmlContent = '';
            if (extension === 'html' || extension === 'htm') {
                htmlContent = content; // Cargar HTML nativo con todas sus negritas y estilos
            } else if (extension === 'md') {
                htmlContent = parseMarkdown(content); // Parsear negritas, cursivas y títulos de markdown
            } else {
                // Texto plano (.txt): conservar saltos de línea con divs, en tipografía proporcional
                htmlContent = content.split('\n').map(line => `<div>${line.trim() || '<br>'}</div>`).join('');
            }
            
            elements.textoEditor.editor.loadHTML(htmlContent);
            state.guion = htmlContent; // Actualizar el estado también
        }
    });

    return { cargarEstado };
}