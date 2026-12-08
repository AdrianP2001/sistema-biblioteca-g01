/* ==========================================================
   Modulo: Devoluciones, Morosidad y Reportes
   Responsable: Emanuel Ernesto Velasco Procel
   Dashboard con informes dinamicos (consulta AJAX simulada).
   Requiere ../devoluciones/js/datos.js
   ========================================================== */
document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const { esc, dinero, hoy } = BIB;
    const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

    // Cada informe consulta los datos y devuelve el resultado (como lo haria un servidor)
    function librosMasSolicitados(meses) {
        const desde = BIB.sumarDias(hoy(), -30 * meses);
        const conteo = {};
        BIB.prestamos().filter((p) => p.fechaPrestamo >= desde)
            .forEach((p) => { conteo[p.libro] = (conteo[p.libro] || 0) + 1; });
        return Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);
    }

    function prestamosPorMes(meses) {
        const ahora = new Date();
        const serie = [];
        for (let i = meses - 1; i >= 0; i--) {
            const f = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
            const clave = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}`;
            serie.push({ clave, etiqueta: `${MESES[f.getMonth()]} ${String(f.getFullYear()).slice(2)}`, total: 0 });
        }
        BIB.prestamos().forEach((p) => {
            const s = serie.find((x) => x.clave === p.fechaPrestamo.slice(0, 7));
            if (s) s.total++;
        });
        return serie;
    }

    function usuariosEnMora() {
        const h = hoy();
        const mapa = {};
        const fila = (p) => (mapa[p.identificacion] = mapa[p.identificacion] ||
            { identificacion: p.identificacion, usuario: p.usuario, vencidos: 0, maxRetraso: 0, multaEstimada: 0, multaPendiente: 0 });
        BIB.prestamos().filter((p) => p.estado === "Activo" && p.fechaLimite < h).forEach((p) => {
            const f = fila(p);
            const dias = BIB.diferenciaDias(p.fechaLimite, h);
            f.vencidos++;
            f.maxRetraso = Math.max(f.maxRetraso, dias);
            f.multaEstimada += dias * BIB.REGLAS.multaPorDiaRetraso;
        });
        BIB.sanciones().filter((s) => s.estado === "Pendiente").forEach((s) => {
            fila(s).multaPendiente += s.monto;
        });
        return Object.values(mapa).sort((a, b) => b.maxRetraso - a.maxRetraso);
    }

    function resumen() {
        const h = hoy();
        const prest = BIB.prestamos();
        return {
            activos: prest.filter((p) => p.estado === "Activo").length,
            vencidos: prest.filter((p) => p.estado === "Activo" && p.fechaLimite < h).length,
            devolucionesMes: BIB.devoluciones().filter((d) => d.fechaDevolucion.slice(0, 7) === h.slice(0, 7)).length,
            multasPendientes: BIB.sanciones().filter((s) => s.estado === "Pendiente").reduce((t, s) => t + s.monto, 0)
        };
    }

    function barras(datos, max) {
        if (!datos.length) return "<p>No hay datos para el período seleccionado.</p>";
        return datos.map((d) => `<div class="barra">
            <span class="barra-etiqueta">${esc(d.etiqueta)}</span>
            <div class="barra-fondo"><div class="barra-valor" style="width:${max ? Math.max(8, (d.valor / max) * 100) : 0}%">${d.valor}</div></div>
        </div>`).join("");
    }

    function pintarHistorial() {
        const lista = BIB.leer(BIB.CLAVES.reportes).slice(-5).reverse();
        $("tablaHistorial").querySelector("tbody").innerHTML = lista.length ? lista.map((r) =>
            `<tr><td>${esc(r.fecha)}</td><td>${esc(r.titulo)}</td><td>${r.meses} mes(es)</td></tr>`).join("")
            : `<tr><td colspan="3">Aún no se han generado informes.</td></tr>`;
    }

    function cargar(registrar) {
        const meses = Number($("rangoMeses").value);
        $("estadoReportes").textContent = "Consultando informes...";
        $("btnActualizar").disabled = true;

        BIB.simularAjax(() => ({
            resumen: resumen(),
            libros: librosMasSolicitados(meses),
            mensual: prestamosPorMes(meses),
            mora: usuariosEnMora()
        })).then((r) => {
            $("cResumenActivos").textContent = r.resumen.activos;
            $("cResumenVencidos").textContent = r.resumen.vencidos;
            $("cResumenDevoluciones").textContent = r.resumen.devolucionesMes;
            $("cResumenMultas").textContent = dinero(r.resumen.multasPendientes);

            const maxL = r.libros.length ? r.libros[0][1] : 0;
            $("graficoLibros").innerHTML = barras(r.libros.map((l) => ({ etiqueta: l[0], valor: l[1] })), maxL);
            const maxM = Math.max(0, ...r.mensual.map((m) => m.total));
            $("graficoMensual").innerHTML = barras(r.mensual.map((m) => ({ etiqueta: m.etiqueta, valor: m.total })), maxM);

            $("tablaMora").querySelector("tbody").innerHTML = r.mora.length ? r.mora.map((u) => `<tr>
                <td>${esc(u.identificacion)}</td><td>${esc(u.usuario)}</td>
                <td>${u.vencidos}</td><td>${u.maxRetraso ? u.maxRetraso + " día(s)" : "—"}</td>
                <td>${dinero(u.multaEstimada)}</td><td>${dinero(u.multaPendiente)}</td></tr>`).join("")
                : `<tr><td colspan="6">No hay usuarios en mora.</td></tr>`;

            if (registrar) {
                const hist = BIB.leer(BIB.CLAVES.reportes);
                hist.push({ id: hist.length + 1, fecha: hoy(), meses, titulo: "Informe general (más solicitados, mensual y mora)" });
                BIB.guardar(BIB.CLAVES.reportes, hist);
            }
            pintarHistorial();
            $("estadoReportes").textContent = `Informes actualizados (últimos ${meses} mes(es)).`;
            $("btnActualizar").disabled = false;
        });
    }

    $("rangoMeses").addEventListener("change", () => cargar(false));
    $("btnActualizar").addEventListener("click", () => cargar(true));
    cargar(false);
});
