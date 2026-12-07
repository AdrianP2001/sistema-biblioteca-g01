document.addEventListener("DOMContentLoaded", () => {
    // 1. Buscador en tiempo real en listar.html
    const inputBuscar = document.getElementById("buscarLibro");
    const tablaLibros = document.getElementById("tablaLibros");
    const tablaEjemplares = document.getElementById("tablaEjemplares");
    const mensajeEstado = document.getElementById("mensajeEstado");

    if (inputBuscar) {
        inputBuscar.addEventListener("input", () => {
            const termino = inputBuscar.value.trim().toLowerCase();

            [tablaLibros, tablaEjemplares].forEach((tabla) => {
                if (!tabla) return;
                const filas = tabla.querySelectorAll("tbody tr");
                filas.forEach((fila) => {
                    const texto = fila.textContent.toLowerCase();
                    fila.style.display = texto.includes(termino) ? "" : "none";
                });
            });
        });
    }

    // 2. Cambio dinámico de estado de ejemplares (simulación AJAX)
    const selectoresEstado = document.querySelectorAll(".selector-estado");
    selectoresEstado.forEach((selector) => {
        selector.addEventListener("change", () => {
            const fila = selector.closest("tr");
            const codigo = fila ? fila.dataset.codigo : "Ejemplar";
            const etiqueta = fila ? fila.querySelector(".etiqueta-estado") : null;
            const nuevoEstado = selector.value;

            if (mensajeEstado) {
                mensajeEstado.textContent = `Actualizando estado de ${codigo} a "${nuevoEstado}"...`;
            }

            setTimeout(() => {
                if (etiqueta) {
                    etiqueta.textContent = nuevoEstado;
                    etiqueta.className = "estado etiqueta-estado ";
                    if (nuevoEstado === "Disponible") {
                        etiqueta.classList.add("estado-activo");
                    } else if (nuevoEstado === "En reparación" || nuevoEstado === "Prestado") {
                        etiqueta.classList.add("estado-pendiente");
                    } else {
                        etiqueta.classList.add("estado-inactivo");
                    }
                }

                if (mensajeEstado) {
                    mensajeEstado.textContent = `Estado actualizado: ${codigo} ahora figura como "${nuevoEstado}".`;
                }
            }, 300);
        });
    });

    // 3. Validación del formulario en crear.html
    const formLibro = document.getElementById("formLibro");
    const mensajeValidacion = document.getElementById("mensajeValidacionLibro");

    if (formLibro && mensajeValidacion) {
        formLibro.addEventListener("submit", (e) => {
            const isbnLimpio = document.getElementById("isbn").value.replace(/[-\s]/g, "");
            const titulo = document.getElementById("titulo").value.trim();
            const autor = document.getElementById("autor").value.trim();
            const editorial = document.getElementById("editorial").value.trim();
            const categoria = document.getElementById("categoria").value;
            const codigoInventario = document.getElementById("codigoInventario").value.trim();
            const ubicacion = document.getElementById("ubicacionEstante").value.trim();

            const errores = [];

            if (!/^(?:\d{10}|\d{13})$/.test(isbnLimpio)) {
                errores.push("El código ISBN debe tener 10 o 13 dígitos (puedes incluir guiones).");
            }
            if (titulo.length < 2) {
                errores.push("Ingresa un título válido para el libro.");
            }
            if (autor.length < 2 || editorial.length < 2) {
                errores.push("Completa los campos de autor y editorial.");
            }
            if (!categoria) {
                errores.push("Selecciona una categoría temática.");
            }
            if (codigoInventario.length < 2) {
                errores.push("Ingresa el código de inventario o barras del ejemplar.");
            }
            if (ubicacion.length < 3) {
                errores.push("Indica la ubicación del ejemplar (pasillo y estante).");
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