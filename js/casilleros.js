let casilleroEditandoId = null;

// Nombres ÚNICOS para no chocar con pisos.js
let modulosCacheCasilleros = [];
let pisosCacheCasilleros = [];

// 1. CARGAR DATOS GLOBALES (Módulos y Pisos)
async function cargarDatosGlobalesCasilleros() {
  try {
    // Pedimos los Módulos
    const resModulos = await fetch(`${API_URL}/modulos`);
    modulosCacheCasilleros = await resModulos.json();

    // Pedimos los Pisos
    const resPisos = await fetch(`${API_URL}/pisos`);
    pisosCacheCasilleros = await resPisos.json();

    // Ahora que tenemos los datos, cargamos el select y la tabla
    llenarSelectPisos();
    obtenerCasilleros();
  } catch (error) {
    console.error("Error al cargar la memoria global: - casilleros.js:22", error);
    alert("Enciende los microservicios de Módulos y Pisos.");
  }
}

// 2. LLENAR EL SELECT DE PISOS
function llenarSelectPisos() {
  const selectPiso = document.getElementById("select-piso");
  let html = '<option value="">Seleccione un Piso...</option>';

  pisosCacheCasilleros.forEach((piso) => {
    // Buscamos el nombre del módulo para este piso
    const moduloDeEstePiso = modulosCacheCasilleros.find(
      (m) => m.id === piso.idModulo,
    );
    const nombreModulo = moduloDeEstePiso
      ? moduloDeEstePiso.nombre
      : `Módulo ${piso.idModulo}`;

    // Agregamos la opción combinada
    html += `<option value="${piso.id}">${nombreModulo} - Piso ${piso.nroPiso}</option>`;
  });

  selectPiso.innerHTML = html;
}

// 3. LEER CASILLEROS (GET y DOBLE JOIN)
async function obtenerCasilleros() {
  const tbody = document.getElementById("tabla-casilleros");
  tbody.innerHTML =
    "<tr><td colspan='5' class='text-center'>Cargando casilleros...</td></tr>";

  try {
    const response = await fetch(`${API_URL}/casilleros`);
    const casilleros = await response.json();

    if (casilleros.length === 0) {
      tbody.innerHTML =
        "<tr><td colspan='5' class='text-center text-muted'>No hay casilleros registrados</td></tr>";
      return;
    }

    let html = "";
    casilleros.forEach((c) => {
      // ⭐ DOBLE JOIN EN EL CLIENTE ⭐
      // a) Buscar el Piso
      const pisoAsociado = pisosCacheCasilleros.find((p) => p.id === c.idPiso);
      const nroPisoReal = pisoAsociado ? pisoAsociado.nroPiso : "N/A";
      const idModuloReal = pisoAsociado ? pisoAsociado.idModulo : -1;

      // b) Buscar el Módulo usando el ID que sacamos del piso
      const moduloAsociado = modulosCacheCasilleros.find(
        (m) => m.id === idModuloReal,
      );
      const nombreModuloReal = moduloAsociado
        ? moduloAsociado.nombre
        : "Módulo N/A";

      let colorBadge =
        c.estado === "DISPONIBLE"
          ? "bg-success"
          : c.estado === "OCUPADO"
            ? "bg-danger"
            : "bg-warning text-dark";

      const numeroCasillero = c.numero ? c.numero : "N/A";

      html += `
                <tr>
                    <td class="ps-3 fw-bold text-secondary">#${c.id}</td>
                    <td>${nombreModuloReal} - Piso ${nroPisoReal}</td>                    
                    <td class="fw-bold">${numeroCasillero}</td>
                    <td><span class="badge ${colorBadge}">${c.estado}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-outline-primary" onclick="prepararEdicionCasillero(${c.id}, ${c.idPiso}, '${numeroCasillero}', '${c.estado}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarCasillero(${c.id})"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>`;
    });
    tbody.innerHTML = html;
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan='5' class="text-danger text-center">Error conectando al servidor de Casilleros</td></tr>`;
  }
}

// 4. GUARDAR CASILLERO (POST o PUT)
async function guardarCasillero(event) {
  event.preventDefault();

  const casilleroData = {
    idPiso: parseInt(document.getElementById("select-piso").value),
    numero: document.getElementById("numero").value,
    estado: document.getElementById("estado").value,
  };

  let url = `${API_URL}/casilleros`;
  let method = "POST";

  if (casilleroEditandoId !== null) {
    casilleroData.id = casilleroEditandoId;
    method = "PUT";
  }

  try {
    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(casilleroData),
    });

    if (response.ok || response.status === 201) {
      alert(
        casilleroEditandoId
          ? "Casillero actualizado"
          : "¡Casillero registrado con éxito!",
      );

      document.getElementById("numero").value = "";
      document.getElementById("estado").value = "DISPONIBLE";
      casilleroEditandoId = null;

      const btnGuardar = document.getElementById("btn-guardar-casillero");
      if (btnGuardar) btnGuardar.textContent = "Guardar Casillero";

      // --- 🔄 SINCRONIZACIÓN TOTAL ---
      obtenerCasilleros(); // Actualiza la tabla de esta vista

      // Notificamos a la vista de Reservas que los datos de casilleros cambiaron
      if (window.cargarDatosGlobalesReservas) {
        console.log(
          "Notificando cambio a vista de Reservas...",
        );
        window.cargarDatosGlobalesReservas();
      }
      // -------------------------------
    } else {
      alert("Fallo al guardar el casillero en el backend.");
    }
  } catch (error) {
    alert("Error de red al intentar guardar.");
  }
}

// 5. PREPARAR EDICION
function prepararEdicionCasillero(id, idPiso, numero, estado) {
  document.getElementById("select-piso").value = idPiso;
  document.getElementById("numero").value = numero;
  document.getElementById("estado").value = estado;
  casilleroEditandoId = id;

  const btnGuardar = document.getElementById("btn-guardar-casillero");
  if (btnGuardar) btnGuardar.textContent = "Actualizar Casillero";

  window.scrollTo(0, 0);
}

// 6. ELIMINAR CASILLERO
async function eliminarCasillero(id) {
  if (confirm("¿Eliminar este casillero?")) {
    try {
      const response = await fetch(`${API_URL}/casilleros?id=${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        obtenerCasilleros();
        if (window.cargarDatosGlobalesReservas) {
          window.cargarDatosGlobalesReservas();
        }
      } else {
        alert("No se pudo eliminar el casillero");
      }
    } catch (error) {
      alert("Error de red al intentar eliminar.");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  cargarDatosGlobalesCasilleros(); // <--- AQUÍ ESTÁ EL CAMBIO
});
