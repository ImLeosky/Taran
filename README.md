# 🚀 Taran - Control de Teatro (v1.4)

**Taran** es una potente consola de control digital e interactiva diseñada específicamente para simplificar y profesionalizar la gestión de luces, efectos de sonido y libretos durante producciones teatrales en vivo. Construida sobre **Electron**, combina la versatilidad de las tecnologías web con la robustez y rendimiento de una aplicación de escritorio nativa.

---

## 🌟 Características Principales

### 🎵 1. Consola de Sonido Inteligente (Panel de Pistas)
* **Gestión de Pistas:** Carga y reproducción múltiple de efectos y bandas sonoras.
* **Líneas de Tiempo de Reproducción (Seekbars):** Cada canción cuenta con una barra de progreso interactiva que muestra el tiempo transcurrido, la duración total de la pista y permite realizar saltos de tiempo (*seek*) arrastrando el selector en vivo.
* **Control de Volumen:** Deslizadores suaves que permiten calibrar los decibelios de cada pista individualmente sin interrumpir las acciones de arrastre de la aplicación.
* **Resaltado Activo:** La pista en reproducción se destaca con un borde verde esmeralda resplandeciente, y su título se pone en negrita de forma reactiva.
* **Reenlace Inteligente de Rutas (Portabilidad):** Si trasladas tu proyecto a otra computadora, el botón **🔗 Buscar Pistas en Carpeta** rastrea en segundos todos tus audios locales y repara los enlaces rotos de forma masiva comparando nombres de archivo de forma tolerante a mayúsculas y minúsculas.
* **Resolución Manual de Pérdidas (⚠️ 🔍):** Si algún archivo no se encuentra en el lote automático, se destaca visualmente en rojo con una etiqueta de advertencia. El operador puede hacer clic en la lupa **`🔍`** individual de esa pista para buscar y vincular su archivo manualmente, reactivando sus controles al instante.

### 💡 2. Panel de Luces Táctil
* **Consola LED Virtual:** Botones interactivos que simulan interruptores físicos de cabina. Al encenderse, brillan con un resplandor neumórfico amarillo neón.
* **Lógica de Arrastre:** Permite arrastrar focos de luces directamente hacia los carriles de la línea de tiempo para programar encendidos (`ON`) o apagados (`SHIFT + Arrastre` para `OFF`).

### 📝 3. Editor de Guión Enriquecido
* **Integración con Trix:** Un procesador de texto enriquecido integrado en cabina para leer y realizar anotaciones sobre la marcha.
* **Ajuste de Tipografía:** Control deslizante para cambiar en tiempo real el tamaño de fuente del libreto, ideal para adaptar la lectura a cabinas oscuras o pantallas a distancia.
* **Importador Avanzado:**
  * **HTML (`.html`, `.htm`):** Carga libretos maquetados de Word o Docs respetando negritas, alineaciones, tamaños y colores nativos.
  * **Markdown (`.md`):** Parser integrado que traduce títulos (`#`), negritas (`**`) y cursivas (`*`) de forma automática en texto enriquecido.
  * **Texto Plano (`.txt`):** Adiós a las tipografías monoespaciadas rígidas. Los archivos de texto plano ahora se adaptan a la fuente elegante del sistema con saltos de línea fluidos.

### ⏱️ 4. Secuenciador / Timeline Multi-Carril
* **Secuenciador por Arrastrar y Soltar:** Programa efectos de sonido, cambios de luces y notas clave de texto arrastrando los bloques desde sus paneles directamente a los carriles del timeline.
* **Bloques Modificables:** Los bloques pueden redimensionarse horizontalmente para ajustar su duración, moverse entre carriles o bloquearse (`🔒`) para evitar desplazamientos accidentales durante el show.
* **Marcador de Posición de Precisión:** Haz clic sobre cualquier espacio vacío de un carril para situar una **línea de guía vertical amarillo neón**. Al presionar "+ Añadir Texto Clave", la nota se creará exactamente en esa posición y carril marcados, en lugar de acumularse al inicio de la línea de tiempo.

---

## 🚀 Novedades de la Versión 1.4

Esta versión representa un salto masivo en estabilidad, portabilidad, usabilidad y estética para el grupo de teatro:

* **Auto-Detección Inteligente de Codificación (Acentos Solucionados):** Integración de `Buffer.isUtf8` a nivel de proceso principal. Detecta en milisegundos si un libreto está guardado en UTF-8 o en formato ANSI de Windows (Windows-1252/Latin1), resolviendo de raíz el bug que transformaba las tildes y las "ñ" en rombos extraños (``).
* **Consola Visual Obsidian (Lavado de Cara UI):**
  * Fondo negro obsidiana profundo (`#0f1114`) y paneles obsidian oscuros con sombras tridimensionales que hacen resaltar los acentos de luz.
  * Colores neón súper vibrantes y de alta saturación para una excelente legibilidad en cabinas oscuras.
  * Scrollbars personalizadas oscuras y delgadas para un acabado de aplicación nativa.
  * Reemplazo de los antiguos emojis pixelados del sistema por iconos vectoriales SVG limpios y nítidos.
* **Resolución del Conflicto de Arrastre Lateral (Guardia de Reordenado):** Implementación de un límite horizontal (`clientX`) de 30px en el gestor de ordenación de pistas. Ahora puedes arrastrar sonidos al timeline con total libertad; el listado izquierdo permanecerá perfectamente inmóvil y estable.
* **Lógica Determinista en Controles de Bloques:** Movimos las acciones de bloquear y eliminar elementos del timeline directamente al evento `mousedown` en lugar de `click`. Esto garantiza una respuesta instantánea y soluciona un bug clásico donde los micro-movimientos del operador cancelaban el clic, impidiendo bloquear o borrar bloques.
* **Doble Clic Blindado:** Añadimos un filtro en el dblclick del timeline para que, si el operador hace doble clic rápido cerca de los controles del bloque (eliminar o candado), no se dispare por error la ventana de edición de texto.
* **Presencia de Marca Optimizada:** Corrección del error de carga inicial de Electron por falta del script `splashPreload.js` (eliminado al ser el splash completamente estático) y ajuste del temporizador de la pantalla de bienvenida a un ritmo perfecto de **6 segundos**.

---

## 🛠️ Requisitos de Desarrollo

- **Node.js** (v18.0.0 o superior)
- **npm** (v9.0.0 o superior)
- Sistema Operativo: Windows, macOS o Linux.

---

## 💻 Instrucciones para Desarrolladores

### 1. Clonar e Instalar Dependencias
Instala los paquetes necesarios en la raíz de tu proyecto:
```bash
npm install
```

### 2. Ejecutar en Modo Desarrollo
Inicia la consola de Taran localmente:
```bash
npm start
```

### 3. Empaquetar la Aplicación (Carpeta Ejecutable)
Compila y genera una carpeta independiente con el ejecutable nativo para tu sistema operativo (se creará en la carpeta `/out`):
```bash
npm run package
```

### 4. Crear un Instalador de Producción
Genera instaladores ejecutables distribuidles (como `.exe` de instalación en Windows):
```bash
npm run make
```

---

## 🎭 Créditos y Autoría
* **Creado por:** Leonardo Cerquera
* **Objetivo:** Facilitar la magia del teatro y brindar un control preciso y seguro tras bambalinas. ✨
