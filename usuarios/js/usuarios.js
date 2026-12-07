document.addEventListener("DOMContentLoaded", () => {
    const inputBuscar = document.getElementById("buscarUsuario");
    const tablaUsuarios = document.getElementById("tablaUsuarios");

    if (inputBuscar && tablaUsuarios) {
        inputBuscar.addEventListener("input", () => {
            const termino = inputBuscar.value.trim().toLowerCase();
            const filas = tablaUsuarios.querySelectorAll("tbody tr");

            filas.forEach((fila) => {
                const textoFila = fila.textContent.toLowerCase();
                fila.style.display = textoFila.includes(termino) ? "" : "none";
            });
        });
    }

    const btnCargarHistorial = document.getElementById("btnCargarHistorial");
    const cuerpoHistorial = document.getElementById("cuerpoHistorial");
    const estadoHistorial = document.getElementById("estadoHistorial");

    if (btnCargarHistorial && cuerpoHistorial && estadoHistorial) {
        btnCargarHistorial.addEventListener("click", () => {
            estadoHistorial.textContent = "Consultando historial de actividad...";

            // Simulación de petición asíncrona (reemplazable por fetch() hacia tu endpoint/API)
            setTimeout(() => {
                const registros = [
                    {
                        fecha: "2026-12-07 09:15",
                        usuario: "carlos.mendoza@ug.edu.ec",
                        evento: "LOGIN",
                        detalle: "Inicio de sesión exitoso (Rol: Estudiante)"
                    },
                    {
                        fecha: "2026-12-07 10:02",
                        usuario: "lucia.paredes@ug.edu.ec",
                        evento: "ESTADO_CAMBIO",
                        detalle: "Marcado como Suspendido por mora"
                    }
                ];

                cuerpoHistorial.innerHTML = registros
                    .map(
                        (item) => `
                        <tr>
                            <td>${item.fecha}</td>
                            <td>${item.usuario}</td>
                            <td>${item.evento}</td>
                            <td>${item.detalle}</td>
                        </tr>
                    `
                    )
                    .join("");

                estadoHistorial.textContent = "Historial actualizado correctamente.";
            }, 400);
        });
    }

    const formUsuario = document.getElementById("formUsuario");
    const mensajeValidacion = document.getElementById("mensajeValidacion");

    if (formUsuario && mensajeValidacion) {
        formUsuario.addEventListener("submit", (e) => {
            const identificacion = document.getElementById("identificacion").value.trim();
            const nombre = document.getElementById("nombreCompleto").value.trim();
            const correo = document.getElementById("correoInstitucional").value.trim();
            const tipo = document.getElementById("tipoUsuario").value;
            const password = document.getElementById("password").value;

            const errores = [];

            if (!/^[0-9A-Za-z-]{6,15}$/.test(identificacion)) {
                errores.push("Ingresa una cédula o matrícula válida (6 a 15 caracteres).");
            }
            if (nombre.length < 3) {
                errores.push("El nombre completo debe tener al menos 3 caracteres.");
            }
            if (!/^[a-zA-Z0-9._%+-]+@ug\.edu\.ec$/i.test(correo)) {
                errores.push("El correo institucional debe tener el formato usuario@ug.edu.ec.");
            }
            if (!tipo) {
                errores.push("Selecciona el tipo de usuario o rol.");
            }
            if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
                errores.push("La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.");
            }

            if (errores.length > 0) {
                e.preventDefault();
                mensajeValidacion.style.display = "block";
                mensajeValidacion.innerHTML = errores.join("<br>");
            } else {
                mensajeValidacion.style.display = "none";
            }
        });
    }
});