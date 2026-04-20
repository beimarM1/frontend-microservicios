let pisoEditandoId = null;
let modulosEnMemoria = []; // Caché local para no saturar el servidor

// 1. FUNCIÓN MAESTRA DE CARGA (La que llama el index.html)
async function cargarDatosGlobales() {
    console.log("Cargando datos frescos para la vista de Pisos... - pisos.js:6");
    await cargarModulosSelect(); // Primero los módulos para el select
    await obtenerPisos();        // Luego los pisos para la tabla
}

// 2. OBTENER PISOS Y HACER EL JOIN EN CLIENTE
async function obtenerPisos() {
    const tbody = document.getElementById("tabla-pisos");
    if (!tbody) return;

    tbody.innerHTML = "<tr><td colspan='4' class='text-center'>Cargando datos...</td></tr>";

    try {
        // Traemos los pisos
        const responsePisos = await fetch(`${API_URL}/pisos`);
        const pisos = await responsePisos.json();

        if (pisos.length === 0) {
            tbody.innerHTML = "<tr><td colspan='4' class='text-center text-muted'>No hay pisos registrados</td></tr>";
            return;
        }

        let html = "";
        pisos.forEach((piso) => {
            // Buscamos el nombre del módulo en la memoria que cargamos en cargarModulosSelect
            const moduloAsociado = modulosEnMemoria.find(m => m.id === piso.idModulo);
            const nombreDelModulo = moduloAsociado ? moduloAsociado.nombre : `Módulo ID: ${piso.idModulo}`;

            html += `
                <tr>
                    <td class="fw-bold text-secondary">#${piso.id}</td>
                    <td>${nombreDelModulo}</td>
                    <td>Piso ${piso.nroPiso}</td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-outline-primary" onclick="prepararEdicionPiso(${piso.id}, ${piso.idModulo}, ${piso.nroPiso})"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarPiso(${piso.id})"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>`;
        });
        tbody.innerHTML = html;
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan='4' class="text-danger text-center">Error de conexión</td></tr>`;
    }
}

// 3. CARGAR MÓDULOS EN EL DESPLEGABLE
async function cargarModulosSelect() {
    const select = document.getElementById("idModulo");
    if (!select) return;

    try {
        const response = await fetch(`${API_URL}/modulos`);
        modulosEnMemoria = await response.json(); // Guardamos en memoria para el Join de la tabla

        let html = '<option value="" disabled selected>Seleccione un módulo...</option>';
        modulosEnMemoria.forEach((modulo) => {
            html += `<option value="${modulo.id}">${modulo.nombre}</option>`;
        });
        select.innerHTML = html;
    } catch (error) {
        select.innerHTML = '<option value="" disabled>Error al cargar módulos</option>';
    }
}

// 4. GUARDAR PISO (POST o PUT)
async function guardarPiso(event) {
    event.preventDefault();

    const pisoData = {
        idModulo: parseInt(document.getElementById("idModulo").value),
        nroPiso: parseInt(document.getElementById("nroPiso").value),
    };

    let url = `${API_URL}/pisos`;
    let method = "POST";

    if (pisoEditandoId !== null) {
        pisoData.id = pisoEditandoId;
        method = "PUT";
    }

    try {
        const response = await fetch(url, {
            method: method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pisoData),
        });

        if (response.ok) {
            alert(pisoEditandoId ? "¡Piso actualizado!" : "¡Piso creado con éxito!");

            // Limpiar formulario
            document.getElementById("idModulo").value = "";
            document.getElementById("nroPiso").value = "";
            pisoEditandoId = null;
            if (document.getElementById("btn-guardar-piso")) {
                document.getElementById("btn-guardar-piso").textContent = "Crear Piso";
            }

            // --- 🔄 SINCRONIZACIÓN ---
            await obtenerPisos(); // Recarga la tabla actual
            
            // Avisamos a la vista de Casilleros que hay cambios
            if (window.cargarDatosGlobalesCasilleros) {
                window.cargarDatosGlobalesCasilleros();
            }
        }
    } catch (error) {
        alert("Error al conectar con el servidor.");
    }
}

// 5. PREPARAR EDICION
function prepararEdicionPiso(id, idModulo, nroPiso) {
    document.getElementById("idModulo").value = idModulo;
    document.getElementById("nroPiso").value = nroPiso;
    pisoEditandoId = id;
    const btn = document.getElementById("btn-guardar-piso");
    if (btn) btn.textContent = "Actualizar Piso";
    window.scrollTo(0, 0);
}

// 6. ELIMINAR PISO
async function eliminarPiso(id) {
    if (confirm("¿Eliminar este piso?")) {
        try {
            const response = await fetch(`${API_URL}/pisos?id=${id}`, { method: "DELETE" });
            if (response.ok) {
                obtenerPisos();
                if (window.cargarDatosGlobalesCasilleros) {
                    window.cargarDatosGlobalesCasilleros();
                }
            }
        } catch (error) {
            alert("Error de red.");
        }
    }
}

// --- 🌏 EXPORTACIÓN GLOBAL ---
window.cargarDatosGlobales = cargarDatosGlobales;
window.guardarPiso = guardarPiso;
window.prepararEdicionPiso = prepararEdicionPiso;
window.eliminarPiso = eliminarPiso;

// Iniciar carga inicial
document.addEventListener("DOMContentLoaded", cargarDatosGlobales);