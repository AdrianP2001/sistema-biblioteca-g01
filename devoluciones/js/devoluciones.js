/* ==========================================================
   Modulo: Devoluciones, Morosidad y Reportes
   Responsable: Emanuel Ernesto Velasco Procel
   Logica de las paginas de devoluciones/ (requiere datos.js)
   ========================================================== */
document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const { esc, dinero, codigo, hoy } = BIB;
    const params = new URLSearchParams(location.search);

    function claseFisico(estado) {
        if (estado === "Buen estado") return "estado-activo";
        if (estado === "Pérdida") return "estado-inactivo";
        return "estado-pendiente";
    }

    function activarBuscador(inputId, tablaId) {
        const input = $(inputId), tabla = $(tablaId);
        if (!input || !tabla) return;
        input.addEventListener("input", () => {
            const t = input.value.trim().toLowerCase();
            tabla.querySelectorAll("tbody tr").forEach((f) => {
                f.style.display = f.textContent.toLowerCase().includes(t) ? "" : "none";
            });
        });
    }

    function mostrarAviso(texto) {
        const aviso = $("mensajeEstado");
        if (aviso && texto) aviso.textContent = texto;
    }

    // ---------- listar.html ----------
    if ($("tablaDevoluciones")) {
        const mensajes = {
            creada: "Devolución registrada. El ejemplar ya fue actualizado en el inventario.",
            editada: "Devolución actualizada y sanciones recalculadas.",
            eliminada: "Devolución eliminada. El préstamo volvió a estar activo."
        };
        mostrarAviso(mensajes[params.get("ok")]);

        const prestamos = BIB.prestamos();
        const sanciones = BIB.sanciones();
        const devs = BIB.devoluciones().sort((a, b) => b.id - a.id);

        $("tablaDevoluciones").querySelector("tbody").innerHTML = devs.length ? devs.map((d) => {
            const p = prestamos.find((x) => x.id === d.prestamoId) || {};
            const s = sanciones.find((x) => x.devolucionId === d.id);
            return `<tr>
                <td>${codigo("DV", d.id)}</td>
                <td>${esc(p.usuario)}<br><small>${esc(p.identificacion)}</small></td>
                <td>${esc(p.libro)}<br><small>${esc(p.ejemplar)}</small></td>
                <td>${esc(p.fechaLimite)}</td>
                <td>${esc(d.fechaDevolucion)}</td>
                <td>${d.diasRetraso}</td>
                <td><span class="estado ${claseFisico(d.estadoFisico)}">${esc(d.estadoFisico)}</span></td>
                <td>${s ? esc(s.tipo) + " " + dinero(s.monto) : "—"}</td>
                <td>
                    <a href="editar.html?id=${d.id}" class="btn btn-editar">Editar</a>
                    <a href="eliminar.html?id=${d.id}" class="btn btn-eliminar">Eliminar</a>
                </td></tr>`;
        }).join("") : `<tr><td colspan="9">Aún no hay devoluciones registradas.</td></tr>`;

        const h = hoy();
        const activos = prestamos.filter((p) => p.estado === "Activo");
        $("tablaPendientes").querySelector("tbody").innerHTML = activos.length ? activos.map((p) => {
            const atraso = Math.max(0, BIB.diferenciaDias(p.fechaLimite, h));
            return `<tr>
                <td>${codigo("PR", p.id)}</td>
                <td>${esc(p.usuario)}</td>
                <td>${esc(p.libro)} (${esc(p.ejemplar)})</td>
                <td>${esc(p.fechaLimite)}</td>
                <td>${atraso > 0 ? `<span class="estado estado-inactivo">${atraso} día(s) de retraso</span>`
                    : `<span class="estado estado-activo">A tiempo</span>`}</td>
                <td><a href="crear.html?prestamo=${p.id}" class="btn btn-crear">Recibir</a></td></tr>`;
        }).join("") : `<tr><td colspan="6">No hay préstamos pendientes de devolución.</td></tr>`;

        activarBuscador("buscarDevolucion", "tablaDevoluciones");
        activarBuscador("buscarPendiente", "tablaPendientes");
    }

    // ---------- crear.html / editar.html ----------
    const form = $("formDevolucion");
    if (form) {
        const modo = form.dataset.modo;
        const selPrestamo = $("prestamo"), inFecha = $("fechaDevolucion");
        const selFisico = $("estadoFisico"), inObs = $("observaciones");
        const error = $("mensajeValidacion"), vista = $("vistaPrevia");
        const prestamos = BIB.prestamos();
        let devActual = null;

        selFisico.innerHTML = BIB.ESTADOS_FISICOS.map((e) => `<option value="${e}">${e}</option>`).join("");
        const textoPrestamo = (p) =>
            `${codigo("PR", p.id)} · ${p.usuario} · ${p.libro} (${p.ejemplar}) · límite ${p.fechaLimite}`;

        if (modo === "editar") {
            devActual = BIB.devoluciones().find((d) => d.id === Number(params.get("id")));
            const p = devActual && prestamos.find((x) => x.id === devActual.prestamoId);
            if (!p) {
                form.innerHTML = `<div class="confirmacion">No se encontró la devolución solicitada.</div>
                    <a href="listar.html" class="btn btn-volver">Volver</a>`;
                return;
            }
            selPrestamo.innerHTML = `<option value="${p.id}">${esc(textoPrestamo(p))}</option>`;
            selPrestamo.disabled = true;
            inFecha.value = devActual.fechaDevolucion;
            selFisico.value = devActual.estadoFisico;
            inObs.value = devActual.observaciones;
        } else {
            const activos = prestamos.filter((p) => p.estado === "Activo");
            selPrestamo.innerHTML = `<option value="">-- Selecciona el préstamo --</option>` +
                activos.map((p) => `<option value="${p.id}">${esc(textoPrestamo(p))}</option>`).join("");
            selPrestamo.value = params.get("prestamo") || "";
            inFecha.value = hoy();
        }
        inFecha.max = hoy();

        function actualizarVista() {
            const p = prestamos.find((x) => x.id === Number(selPrestamo.value));
            if (!p || !inFecha.value) {
                vista.textContent = "Selecciona un préstamo y una fecha para ver el cálculo de la sanción.";
                return;
            }
            const c = BIB.calcular(p, inFecha.value, selFisico.value);
            vista.innerHTML = `<strong>Días de retraso:</strong> ${c.dias}<br>
                <strong>Sanción:</strong> ${c.multa > 0
                    ? `${dinero(c.multa)}${c.suspension > 0 ? ` y suspensión de ${c.suspension} día(s)` : ""} (${esc(c.motivo)})`
                    : "Ninguna"}<br>
                <strong>El ejemplar quedará:</strong> ${BIB.ESTADO_EJEMPLAR[selFisico.value]}`;
        }
        [selPrestamo, inFecha, selFisico].forEach((el) => el.addEventListener("change", actualizarVista));
        actualizarVista();

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const p = prestamos.find((x) => x.id === Number(selPrestamo.value));
            const errores = [];
            if (!p) errores.push("Selecciona el préstamo que se está devolviendo.");
            if (!inFecha.value) errores.push("Indica la fecha de devolución.");
            else {
                if (inFecha.value > hoy()) errores.push("La fecha de devolución no puede ser futura.");
                if (p && inFecha.value < p.fechaPrestamo) errores.push("La devolución no puede ser anterior al préstamo.");
            }
            if (selFisico.value !== "Buen estado" && inObs.value.trim().length < 5) {
                errores.push("Describe el daño o la pérdida en las observaciones (mínimo 5 caracteres).");
            }
            if (errores.length) {
                error.classList.remove("oculto");
                error.innerHTML = errores.map(esc).join("<br>");
                return;
            }
            error.classList.add("oculto");
            if (modo === "editar") {
                BIB.actualizarDevolucion(devActual.id, inFecha.value, selFisico.value, inObs.value.trim());
                location.href = "listar.html?ok=editada";
            } else {
                BIB.registrarDevolucion(p.id, inFecha.value, selFisico.value, inObs.value.trim());
                location.href = "listar.html?ok=creada";
            }
        });
    }

    // ---------- eliminar.html ----------
    if ($("detalleEliminar")) {
        const d = BIB.devoluciones().find((x) => x.id === Number(params.get("id")));
        const p = d && BIB.prestamos().find((x) => x.id === d.prestamoId);
        if (!d || !p) {
            $("detalleEliminar").textContent = "No se encontró la devolución solicitada.";
            $("btnConfirmar").style.display = "none";
        } else {
            $("detalleEliminar").textContent =
                `Se eliminará la devolución ${codigo("DV", d.id)} de "${p.libro}" (${p.usuario}). ` +
                `Se borrarán también su sanción e incidencia, y el préstamo volverá a estar activo. Esta acción no se puede deshacer.`;
            $("btnConfirmar").addEventListener("click", () => {
                BIB.eliminarDevolucion(d.id);
                location.href = "listar.html?ok=eliminada";
            });
        }
    }

    // ---------- sanciones.html ----------
    if ($("tablaSanciones")) {
        const pintar = () => {
            const h = hoy();
            const lista = BIB.sanciones().sort((a, b) => b.id - a.id);
            const pendiente = lista.filter((s) => s.estado === "Pendiente").reduce((t, s) => t + s.monto, 0);
            $("resumenSanciones").textContent =
                `${lista.length} sanción(es) registradas. Multas pendientes de pago: ${dinero(pendiente)}.`;
            $("tablaSanciones").querySelector("tbody").innerHTML = lista.length ? lista.map((s) => {
                const susp = !s.fechaFin ? "—" : (s.fechaFin >= h ? `Vigente hasta ${s.fechaFin}` : `Finalizada (${s.fechaFin})`);
                return `<tr>
                    <td>${codigo("SM", s.id)}</td>
                    <td>${esc(s.usuario)}<br><small>${esc(s.identificacion)}</small></td>
                    <td>${esc(s.tipo)}</td><td>${esc(s.motivo)}</td>
                    <td>${dinero(s.monto)}</td><td>${susp}</td>
                    <td><span class="estado ${s.estado === "Pagada" ? "estado-activo" : "estado-pendiente"}">${s.estado}</span></td>
                    <td>${s.estado === "Pendiente"
                        ? `<button class="btn btn-crear" data-pagar="${s.id}">Marcar pagada</button>` : "—"}</td></tr>`;
            }).join("") : `<tr><td colspan="8">No hay sanciones registradas.</td></tr>`;
        };
        $("tablaSanciones").addEventListener("click", (e) => {
            const id = e.target.dataset.pagar;
            if (!id) return;
            const lista = BIB.sanciones();
            const s = lista.find((x) => x.id === Number(id));
            if (s) { s.estado = "Pagada"; BIB.guardar(BIB.CLAVES.sanciones, lista); }
            pintar();
        });
        pintar();
        activarBuscador("buscarSancion", "tablaSanciones");
    }

    // ---------- incidencias.html ----------
    if ($("tablaIncidencias")) {
        const filtro = $("filtroIncidencia");
        const pintar = () => {
            const lista = BIB.incidencias().sort((a, b) => b.id - a.id)
                .filter((i) => !filtro.value || i.estado === filtro.value);
            $("tablaIncidencias").querySelector("tbody").innerHTML = lista.length ? lista.map((i) => `<tr>
                <td>${codigo("IN", i.id)}</td>
                <td>${esc(i.libro)}<br><small>${esc(i.ejemplar)}</small></td>
                <td><span class="estado ${claseFisico(i.tipo)}">${esc(i.tipo)}</span></td>
                <td>${esc(i.descripcion)}</td><td>${esc(i.fecha)}</td>
                <td><span class="estado ${i.estado === "Resuelta" ? "estado-activo" : "estado-pendiente"}">${i.estado}</span></td>
                <td><button class="btn btn-editar" data-cambiar="${i.id}">${i.estado === "Abierta" ? "Resolver" : "Reabrir"}</button></td>
                </tr>`).join("") : `<tr><td colspan="7">No hay incidencias para mostrar.</td></tr>`;
        };
        $("tablaIncidencias").addEventListener("click", (e) => {
            const id = e.target.dataset.cambiar;
            if (!id) return;
            const lista = BIB.incidencias();
            const i = lista.find((x) => x.id === Number(id));
            if (i) { i.estado = i.estado === "Abierta" ? "Resuelta" : "Abierta"; BIB.guardar(BIB.CLAVES.incidencias, lista); }
            pintar();
        });
        filtro.addEventListener("change", pintar);
        pintar();
        activarBuscador("buscarIncidencia", "tablaIncidencias");
    }

    // ---------- notificaciones.html ----------
    if ($("tablaNotificaciones")) {
        const pintar = (lista) => {
            $("tablaNotificaciones").querySelector("tbody").innerHTML = lista.length ? lista.map((n) => `<tr>
                <td>${esc(n.usuario)}<br><small>${esc(n.identificacion)}</small></td>
                <td><span class="estado ${n.tipo === "Vencido" ? "estado-inactivo" : "estado-pendiente"}">${n.tipo}</span></td>
                <td>${esc(n.mensaje)}</td><td>${esc(n.generada)}</td>
                <td><span class="estado ${n.estado === "Enviada" ? "estado-activo" : "estado-pendiente"}">${n.estado}</span></td>
                <td>${n.estado === "Pendiente" ? `<button class="btn btn-crear" data-enviar="${n.id}">Marcar enviada</button>` : "—"}</td>
                </tr>`).join("") : `<tr><td colspan="6">No hay préstamos por vencer ni vencidos.</td></tr>`;
        };
        const generar = () => {
            $("mensajeEstado").textContent = "Buscando préstamos por vencer y vencidos...";
            BIB.simularAjax(() => BIB.generarNotificaciones()).then((lista) => {
                pintar(lista);
                $("mensajeEstado").textContent =
                    `Avisos actualizados: ${lista.length} (se avisa ${BIB.REGLAS.diasAvisoPrevio} día(s) antes del vencimiento y cuando ya venció).`;
            });
        };
        $("btnGenerar").addEventListener("click", generar);
        $("tablaNotificaciones").addEventListener("click", (e) => {
            const id = e.target.dataset.enviar;
            if (!id) return;
            const lista = BIB.notificaciones();
            const n = lista.find((x) => x.id === Number(id));
            if (n) { n.estado = "Enviada"; BIB.guardar(BIB.CLAVES.notificaciones, lista); }
            pintar(lista);
        });
        generar();
    }
});
