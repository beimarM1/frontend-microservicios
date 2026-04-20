let usuarioEditandoId = null;

// 1. LEER USUARIOS Y SEPARARLOS EN DOS TABLAS
async function obtenerUsuarios() {
    const tbodyEst = document.getElementById('tabla-estudiantes');
    const tbodyAdm = document.getElementById('tabla-admin');
    
    tbodyEst.innerHTML = "<tr><td colspan='4' class='text-center'>Cargando...</td></tr>";
    tbodyAdm.innerHTML = "<tr><td colspan='4' class='text-center'>Cargando...</td></tr>";

    try {
        const response = await fetch(`${API_URL}/usuarios`);
        const datos = await response.json();
        
        let htmlEst = "";
        let htmlAdm = "";

        datos.forEach(u => {
            let uJson = encodeURIComponent(JSON.stringify(u));

            if (u.tipoUsuario === 'ESTUDIANTE') {
                htmlEst += `
                    <tr>
                        <td class="fw-bold">${u.registro}</td>
                        <td>${u.nombre}</td>
                        <td>${u.carrera} (Sem. ${u.semestre})</td>
                        <td class="text-end">
                            <button class="btn btn-sm btn-outline-primary" onclick="prepararEdicionUsuario('${uJson}')"><i class="bi bi-pencil"></i></button>
                            <button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario(${u.id})"><i class="bi bi-trash"></i></button>
                        </td>
                    </tr>`;
            } else {
                htmlAdm += `
                    <tr>
                        <td class="fw-bold">${u.registro}</td>
                        <td>${u.nombre}</td>
                        <td><span class="badge bg-danger">${u.cargo}</span></td>
                        <td class="text-end">
                            <button class="btn btn-sm btn-outline-primary" onclick="prepararEdicionUsuario('${uJson}')"><i class="bi bi-pencil"></i></button>
                            <button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario(${u.id})"><i class="bi bi-trash"></i></button>
                        </td>
                    </tr>`;
            }
        });

        tbodyEst.innerHTML = htmlEst || "<tr><td colspan='4' class='text-center text-muted'>No hay estudiantes</td></tr>";
        tbodyAdm.innerHTML = htmlAdm || "<tr><td colspan='4' class='text-center text-muted'>No hay administrativos</td></tr>";
    } catch (error) {
        tbodyEst.innerHTML = `<tr><td colspan='4' class="text-danger">Error de conexión</td></tr>`;
        tbodyAdm.innerHTML = `<tr><td colspan='4' class="text-danger">Error de conexión</td></tr>`;
    }
}
// 2. GUARDAR USUARIO (POST o PUT)
async function guardarUsuario(event, tipo) {
    event.preventDefault();
    
    let usuarioData = { tipoUsuario: tipo };

    if (tipo === 'ESTUDIANTE') {
        // Para estudiantes solo capturamos los datos académicos
        usuarioData.registro = document.getElementById('registro-est').value;
        usuarioData.nombre = document.getElementById('nombre-est').value;
        usuarioData.carrera = document.getElementById('carrera').value;
        usuarioData.semestre = parseInt(document.getElementById('semestre').value);
        
        // 🔑 TRUCO: Como quitaste el input, le asignamos su registro como pass 
        // por defecto para que el Microservicio de Usuarios no de error de validación.
        usuarioData.password = usuarioData.registro; 

    } else {
        // Para administrativos mantenemos el campo de contraseña
        usuarioData.registro = document.getElementById('registro-adm').value;
        usuarioData.nombre = document.getElementById('nombre-adm').value;
        usuarioData.cargo = document.getElementById('cargo').value;
        
        let pwd = document.getElementById('password-adm').value;
        if(pwd) usuarioData.password = pwd;
    }

    let url = `${API_URL}/usuarios`;
    let method = usuarioEditandoId ? 'PUT' : 'POST';
    if (usuarioEditandoId) usuarioData.id = usuarioEditandoId;

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(usuarioData)
        });

        if (response.ok || response.status === 201) {
            alert(usuarioEditandoId ? '¡Datos actualizados!' : '¡Usuario registrado con éxito!');
            
            // Limpiar formularios
            document.getElementById('form-estudiante').reset();
            document.getElementById('form-admin').reset();
            
            usuarioEditandoId = null;
            document.getElementById('btn-guardar-est').textContent = 'Guardar Estudiante';
            document.getElementById('btn-guardar-adm').textContent = 'Guardar Administrativo';

            // --- 🔄 SINCRONIZACIÓN ---
            obtenerUsuarios(); // Refresca la tabla actual
            
            // Avisamos a Reservas por si se creó un nuevo estudiante
            if (window.cargarDatosGlobalesReservas) {
                window.cargarDatosGlobalesReservas();
            }
        } else {
            alert('Error: Revisa que el número de registro no esté duplicado.');
        }
    } catch (error) {
        alert('Error de conexión: El Microservicio de Usuarios está apagado.');
    }
}

// No olvides exportarla para que el index.html la vea
window.guardarUsuario = guardarUsuario;
// 3. PREPARAR EDICION
function prepararEdicionUsuario(uJsonEnconded) {
    const u = JSON.parse(decodeURIComponent(uJsonEnconded));
    usuarioEditandoId = u.id;
    
    if (u.tipoUsuario === 'ESTUDIANTE') {
        // Descomenta la siguiente línea si tienes la función mostrarVista en tu archivo principal:
        // mostrarVista('vista-estudiantes'); 
        
        document.getElementById('registro-est').value = u.registro;
        document.getElementById('nombre-est').value = u.nombre;
        document.getElementById('password-est').value = ''; 
        document.getElementById('carrera').value = u.carrera;
        document.getElementById('semestre').value = u.semestre;
        document.getElementById('btn-guardar-est').textContent = 'Actualizar Estudiante';
    } else {
        // mostrarVista('vista-admin');
        
        document.getElementById('registro-adm').value = u.registro;
        document.getElementById('nombre-adm').value = u.nombre;
        document.getElementById('password-adm').value = '';
        document.getElementById('cargo').value = u.cargo;
        document.getElementById('btn-guardar-adm').textContent = 'Actualizar Administrativo';
    }
    
    window.scrollTo(0, 0);
}

// 4. ELIMINAR USUARIO
async function eliminarUsuario(id) {
    if (confirm('¿Eliminar usuario de forma permanente?')) {
        try {
            const response = await fetch(`${API_URL}/usuarios?id=${id}`, { method: 'DELETE' });
            if (response.ok) obtenerUsuarios();
            else alert('No se pudo eliminar');
        } catch (error) {
            alert('Error de red.');
        }
    }
}

document.addEventListener('DOMContentLoaded', obtenerUsuarios);