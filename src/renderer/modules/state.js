export let appState = {
    pistas: [],
    luces: [],
    guion: "",
    cues: [],
    // Cambiado de un número a un array de objetos para nombres editables
    timelineLanes: [
        { id: `lane-${Date.now()}-1`, name: "Carril 1" },
        { id: `lane-${Date.now()}-2`, name: "Carril 2" },
        { id: `lane-${Date.now()}-3`, name: "Carril 3" },
    ]
};

export let audios = {};