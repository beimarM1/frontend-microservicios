async function iniciarSesion(event) {
  event.preventDefault(); // Evita que la página se recargue

  const registro = document.getElementById("login-registro").value;
  const password = document.getElementById("login-password").value;
  const btnLogin = document.getElementById("btn-login");

  btnLogin.disabled = true;
  btnLogin.textContent = "Verificando...";

  try {
    // Hacemos POST a nuestro microservicio de Usuarios
    const response = await fetch(`${API_URL}/usuarios/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registro: registro, password: password }),
    });

    // Tu Java devuelve código 401 si falla, o 200 si es exitoso
    if (response.ok) {
      const data = await response.json(); // Lee el JSON {"exito":true, "rol":"...", "nombre":"..."}

      if (data.exito) {
        alert(`¡Bienvenido al sistema, ${data.nombre}!`);
        localStorage.setItem("sesion_id", data.id);
        localStorage.setItem("sesion_nombre", data.nombre);
        localStorage.setItem("sesion_rol", data.rol);
        // 1. APARECEMOS EL MENÚ LATERAL
        document.getElementById("menu-lateral").style.display = "block";
        document.getElementById("contenido-principal").style.marginLeft =
          "250px"; // Volvemos a empujar el contenido

        // 2. CONTROL DE ROLES (RBAC)
        if (data.rol === "ESTUDIANTE") {
          // Si es estudiante, le ocultamos todas las opciones administrativas del menú
          document.getElementById("nav-modulos").style.display = "none";
          document.getElementById("nav-pisos").style.display = "none";
          document.getElementById("nav-casilleros").style.display = "none";
          // Buscamos los enlaces de Estudiantes y Admins para ocultarlos también
          const enlaces = document.querySelectorAll(".sidebar a");
          enlaces[3].style.display = "none"; // Estudiantes
          enlaces[4].style.display = "none"; // Administrativos

          // Lo mandamos directo a Reservas
          cambiarVista("vista-reservas");
        } else if (data.rol === "ADMINISTRADOR") {
          // El admin ve todo, lo mandamos a Casilleros por defecto
          cambiarVista("vista-casilleros");
        }
      } else {
        alert("Error: " + data.mensaje);
        btnLogin.disabled = false;
        btnLogin.textContent = "Ingresar al Sistema";
      }
    } else {
      alert("Credenciales incorrectas. Verifique su registro y contraseña.");
      btnLogin.disabled = false;
      btnLogin.textContent = "Ingresar al Sistema";
    }
  } catch (error) {
    console.error("Error en el login: - login.js:61", error);
    alert(
      "Error de conexión. Verifique que el Gateway de Usuarios esté encendido.",
    );
    btnLogin.disabled = false;
    btnLogin.textContent = "Ingresar al Sistema";
  }
}

// Función para cerrar la sesión y reiniciar la vista
function cerrarSesion(event) {
  if (event) event.preventDefault(); // Evita que la página salte hacia arriba

  if (confirm("¿Estás seguro de que deseas cerrar sesión?")) {
    // ⭐ EL PASO MÁS IMPORTANTE: Borrar la memoria de la sesión
    localStorage.clear(); 

    // 1. Volvemos a esconder el menú lateral
    document.getElementById("menu-lateral").style.display = "none";

    // 2. Le quitamos el margen al contenido para que el Login se centre bien
    document.getElementById("contenido-principal").style.marginLeft = "0px";

    // 3. Limpiamos las contraseñas o textos que se hayan quedado escritos
    document.getElementById("form-login").reset();

    // 4. Volvemos a la pantalla de Login y forzamos a que el botón se reinicie
    const btnLogin = document.getElementById("btn-login");
    if (btnLogin) {
      btnLogin.disabled = false;
      btnLogin.textContent = "Ingresar al Sistema";
    }

    cambiarVista("vista-login");
  }
}