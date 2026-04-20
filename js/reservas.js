let reservaEditandoId = null;
let reservasPendientes = [];

// CACHÉ GLOBAL PARA EL "JOIN" EN EL FRONTEND
let usuariosEnMemoria = [];
let casillerosEnMemoria = [];

// 1. CARGAR DATOS GLOBALES (Usuarios y Casilleros)
async function cargarDatosGlobalesReservas() {
  try {
    const resUsuarios = await fetch(`${API_URL}/usuarios`);
    const resCasilleros = await fetch(`${API_URL}/casilleros`);

    if (resUsuarios.ok) usuariosEnMemoria = await resUsuarios.json();
    if (resCasilleros.ok) casillerosEnMemoria = await resCasilleros.json();

    llenarFormulario();
    obtenerReservas();
  } catch (error) {
    console.error("Error cargando la memoria global: - reservas.js:20", error);
    // Silenciamos la alerta para que no moleste en el login
  }
}

// 1.5 LLENAR SELECTS DEL FORMULARIO (Totalmente corregido, sin el admin)
function llenarFormulario() {
  const selectEst = document.getElementById("select-estudiante");
  const selectCas = document.getElementById("select-casilleros");

  selectEst.innerHTML = '<option value="">Seleccione un Estudiante...</option>';
  selectCas.innerHTML = ""; // Limpiamos opciones anteriores

  usuariosEnMemoria.forEach((u) => {
    if (u.tipoUsuario === "ESTUDIANTE") {
      selectEst.innerHTML += `<option value="${u.id}">${u.nombre} (${u.registro})</option>`;
    }
  });

  casillerosEnMemoria.forEach((c) => {
    if (c.estado === "DISPONIBLE") {
      let nombreCasillero = c.numero ? c.numero : `ID: ${c.id}`;
      selectCas.innerHTML += `<option value="${c.id}" data-nombre="${nombreCasillero}">${nombreCasillero}</option>`;
    }
  });
}

/// 2. OBTENER Y MOSTRAR RESERVAS
async function obtenerReservas() {
  const tbody = document.getElementById("tabla-reservas");
  
  // 🚩 CAMBIO: colspan='7' porque ahora son 7 columnas en total
  tbody.innerHTML = "<tr><td colspan='7' class='text-center'>Consultando microservicios...</td></tr>";

  try {
    const response = await fetch(`${API_URL}/reservas`);
    const datos = await response.json();

    if (datos.length === 0) {
      tbody.innerHTML = "<tr><td colspan='7' class='text-center text-muted'>No hay reservas registradas</td></tr>";
      return;
    }

    let html = "";
    datos.forEach((r) => {
      const estudianteInfo = usuariosEnMemoria.find((u) => u.id === r.idEstudiante);
      const adminInfo = usuariosEnMemoria.find((u) => u.id === r.idAdministrador);

      const nombreEstudianteReal = estudianteInfo ? estudianteInfo.nombre : "Usuario Eliminado";
      const nombreAdminReal = adminInfo ? adminInfo.nombre : "Admin Eliminado";

      const nombresCasilleros = [];
      if (r.casillerosIds && r.casillerosIds.length > 0) {
        r.casillerosIds.forEach((idCas) => {
          const cas = casillerosEnMemoria.find((c) => c.id === idCas);
          nombresCasilleros.push(cas ? cas.numero || cas.id : `ID ${idCas}`);
        });
      }

      // ✂️ Fecha limpia (YYYY-MM-DD)
      let fechaCorta = r.fecha ? r.fecha.substring(0, 10) : "Hoy";

      html += `
        <tr>
            <td class="ps-3 fw-bold text-secondary">#${r.id}</td>
            <td class="fw-bold">${nombreEstudianteReal}</td>
            <td><small class="text-muted">${nombreAdminReal}</small></td>
            <td><span class="badge bg-primary px-3 py-2">${nombresCasilleros.join(" - ")}</span></td>
            <td>${fechaCorta}</td> 
            <td><span class="badge bg-success">${r.estado}</span></td> 
            <td class="text-end">
                <button class="btn btn-sm btn-outline-danger" onclick="eliminarReserva(${r.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
  } catch (error) {
    // 🚩 CAMBIO: colspan='7' aquí también
    tbody.innerHTML = `<tr><td colspan='7' class="text-danger text-center">Error de conexión con ReservaServidor</td></tr>`;
  }
}

// 3. AÑADIR A COLA DE RESERVAS (Usando la sesión silenciosa)
function agregarReservaCola(event) {
  event.preventDefault();

  const selectCasilleros = document.getElementById("select-casilleros");
  const selectEstudiante = document.getElementById("select-estudiante");

  // OBTENEMOS EL ADMIN SILENCIOSAMENTE DESDE LA SESIÓN
  const idAdminLogueado = localStorage.getItem("sesion_id");

  if (!idAdminLogueado) {
    alert(
      "Error: Su sesión ha expirado o no ha iniciado sesión como Administrador.",
    );
    return;
  }

  const opcionesSeleccionadas = Array.from(selectCasilleros.selectedOptions);
  const casillerosIds = opcionesSeleccionadas.map((option) =>
    parseInt(option.value),
  );
  const casillerosNombres = opcionesSeleccionadas.map((option) =>
    option.getAttribute("data-nombre"),
  );

  if (casillerosIds.length === 0) {
    alert("Debe seleccionar al menos un casillero");
    return;
  }

  const nuevaReserva = {
    idEstudiante: parseInt(selectEstudiante.value),
    nombreCliente:
      selectEstudiante.options[selectEstudiante.selectedIndex].text,
    idAdministrador: parseInt(idAdminLogueado),
    estado: "ACTIVO",
    casillerosIds: casillerosIds,
    casillerosNombres: casillerosNombres,
  };

  reservasPendientes.push(nuevaReserva);
  actualizarUIPendientes();
  document.querySelector("form").reset();
}

function actualizarUIPendientes() {
  const lista = document.getElementById("lista-pendientes");
  lista.innerHTML = "";

  if (reservasPendientes.length === 0) {
    lista.innerHTML =
      '<li class="list-group-item text-muted text-center"><small>No hay reservas pendientes</small></li>';
    return;
  }

  reservasPendientes.forEach((res, index) => {
    lista.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>${res.nombreCliente}</strong><br>
                    <small class="text-muted">Casilleros: ${res.casillerosNombres.join(", ")}</small>
                </div>
                <button class="btn btn-sm btn-outline-danger border-0" onclick="quitarDeCola(${index})" type="button"><i class="bi bi-x"></i></button>
            </li>`;
  });
}

function quitarDeCola(index) {
  reservasPendientes.splice(index, 1);
  actualizarUIPendientes();
}

// 3.5 GUARDAR TODAS LAS RESERVAS EN BATCH (POST)
async function guardarReservasBatch() {
  if (reservasPendientes.length === 0) {
    alert("No hay reservas pendientes en guardar.");
    return;
  }

  let exito = true;
  const botonGuardar = document.getElementById("btn-guardar-reserva");
  botonGuardar.disabled = true;
  botonGuardar.textContent = "Guardando...";

  for (let reservaData of reservasPendientes) {
    let bodyToSend = {
      idEstudiante: reservaData.idEstudiante,
      idAdministrador: parseInt(localStorage.getItem("sesion_id")),
      estado: reservaData.estado,
      casillerosIds: reservaData.casillerosIds,
    };

    try {
      const response = await fetch(`${API_URL}/reservas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyToSend),
      });

      if (response.ok || response.status === 201) {
        // ⭐ LA MAGIA AQUÍ: Si la reserva se guardó, ocupamos los casilleros
        console.log("Reserva exitosa, actualizando casilleros... - reservas.js:205");

        // Como casillerosIds es un Array [1, 2, 3], los recorremos uno por uno
        for (let id of reservaData.casillerosIds) {
          await actualizarEstadoCasillero(id, "OCUPADO");
        }
      } else {
        exito = false;
      }
    } catch (error) {
      exito = false;
    }
  }

  botonGuardar.disabled = false;
  botonGuardar.textContent = "Guardar Todo";

  if (exito) {
    alert("¡Todas las reservas fueron registradas exitosamente!");
    reservasPendientes = [];
    actualizarUIPendientes();
    cargarDatosGlobalesReservas();
  } else {
    alert("Hubo uno o más errores al guardar el lote. Revisa la consola F12.");
    cargarDatosGlobalesReservas();
  }
}

// 4. ELIMINAR RESERVA
async function eliminarReserva(id) {
  if (confirm("¿Eliminar esta reserva definitivamente?")) {
    try {
      const response = await fetch(`${API_URL}/reservas?id=${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        cargarDatosGlobalesReservas();
      } else {
        alert("No se pudo eliminar la reserva");
      }
    } catch (error) {
      alert("Error de red");
    }
  }
}
// Función para avisar al microservicio de Casilleros que cambie el estado
async function actualizarEstadoCasillero(idCasillero, nuevoEstado) {
  try {
    // Usamos el API_URL que ya tienes configurado
    // Ojo: Asegúrate que tu microservicio de Casilleros acepte PUT en esta ruta
    const response = await fetch(`${API_URL}/casilleros`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: idCasillero,
        estado: nuevoEstado,
      }),
    });

    if (response.ok) {
      console.log(
        `✅ Casillero ${idCasillero} actualizado a ${nuevoEstado}`,
      );
      return true;
    } else {
      console.error(
        `❌ Error al actualizar casillero ${idCasillero}`,
      );
      return false;
    }
  } catch (error) {
    console.error(
      "Error de red al actualizar casillero:",
      error,
    );
    return false;
  }
}
// Iniciar al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  cargarDatosGlobalesReservas();
});
