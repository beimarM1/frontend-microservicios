let moduloEditandoId = null;

// 1. OBTENER Y MOSTRAR MÓDULOS (GET)
async function obtenerModulos() {
  const tbody = document.getElementById("tabla-modulos");
  if (!tbody) return; 
  
  // 🗑️ Limpiamos la tabla antes de cargar para evitar duplicados visuales
  tbody.innerHTML = "<tr><td colspan='3' class='text-center'>Cargando módulos...</td></tr>";

  try {
    const response = await fetch(`${API_URL}/modulos`);
    if (!response.ok) throw new Error("Gateway no responde");

    const datos = await response.json();

    if (datos.length === 0) {
      tbody.innerHTML = "<tr><td colspan='3' class='text-center text-muted'>No hay módulos registrados</td></tr>";
      return;
    }

    let html = "";
    datos.forEach((modulo) => {
      html += `
                <tr>
                    <td class="ps-4 fw-bold text-secondary">#${modulo.id}</td>
                    <td class="fw-bold">${modulo.nombre}</td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm btn-outline-primary me-2" onclick="prepararEdicionModulo(${modulo.id}, '${modulo.nombre}')"><i class="bi bi-pencil"></i> Editar</button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarModulo(${modulo.id})"><i class="bi bi-trash"></i> Eliminar</button>
                    </td>
                </tr>`;
    });
    tbody.innerHTML = html;
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan='3' class="text-danger text-center"><i class="bi bi-exclamation-triangle"></i> Error de conexión</td></tr>`;
  }
}

// 2. GUARDAR MÓDULO (POST o PUT)
async function guardarModulo(event) {
  event.preventDefault();

  const inputNombre = document.getElementById("nombreModulo");
  const moduloData = { nombre: inputNombre.value };

  let url = `${API_URL}/modulos`;
  let method = "POST";

  if (moduloEditandoId !== null) {
    moduloData.id = moduloEditandoId;
    method = "PUT";
  }

  try {
    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(moduloData),
    });

    if (response.ok || response.status === 201) {
      alert(moduloEditandoId ? "¡Módulo actualizado!" : "¡Edificio (Módulo) registrado con éxito!");

      // Limpieza del formulario
      inputNombre.value = "";
      moduloEditandoId = null;
      document.getElementById("btn-guardar-modulo").textContent = "Guardar Módulo";

      // --- 🔄 SINCRONIZACIÓN INMEDIATA ---
      obtenerModulos(); // Actualiza la tabla aquí mismo
      
      // 🚩 Notificamos a la vista de Pisos para que actualice sus selects
      if (window.cargarDatosGlobales) {
        console.log("Sincronizando con Microservicio de Pisos...");
        window.cargarDatosGlobales();
      }
      // ----------------------------------

    } else {
      alert("Error al guardar el módulo.");
    }
  } catch (error) {
    alert("Fallo de red: Revisa el API Gateway.");
  }
}

// 3. PREPARAR EDICIÓN
function prepararEdicionModulo(id, nombre) {
  const inputNombre = document.getElementById("nombreModulo");
  const btnGuardar = document.getElementById("btn-guardar-modulo");

  if (inputNombre) inputNombre.value = nombre;
  moduloEditandoId = id;

  if (btnGuardar) btnGuardar.textContent = "Actualizar Módulo";
  window.scrollTo(0, 0);
}

// 4. ELIMINAR MÓDULO (DELETE)
async function eliminarModulo(id) {
  if (confirm("¿Está seguro de eliminar este módulo?")) {
    try {
      const response = await fetch(`${API_URL}/modulos?id=${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        obtenerModulos();
        // 🚩 Notificamos a Pisos que un módulo desapareció
        if (window.cargarDatosGlobales) {
            window.cargarDatosGlobales();
        }
      } else {
        alert("No se pudo eliminar.");
      }
    } catch (error) {
      alert("Error de red.");
    }
  }
}

// --- 🌏 EXPORTACIÓN GLOBAL ---
// Esto permite que index.html encuentre las funciones al cambiar de vista
window.obtenerModulos = obtenerModulos;
window.guardarModulo = guardarModulo;
window.prepararEdicionModulo = prepararEdicionModulo;
window.eliminarModulo = eliminarModulo;

// Iniciar al cargar la página
document.addEventListener("DOMContentLoaded", obtenerModulos);