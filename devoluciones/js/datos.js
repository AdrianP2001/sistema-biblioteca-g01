/* ==========================================================
   Modulo: Devoluciones, Morosidad y Reportes
   Responsable: Emanuel Ernesto Velasco Procel
   Capa de datos (localStorage) y reglas de negocio.
   Lo usan devoluciones/ y reportes/.
   ========================================================== */
const BIB = (() => {
    const CLAVES = {
        prestamos: "biblioteca_g01_prestamos",
        devoluciones: "biblioteca_g01_devoluciones",
        sanciones: "biblioteca_g01_sanciones",
        incidencias: "biblioteca_g01_incidencias",
        notificaciones: "biblioteca_g01_notificaciones",
        reportes: "biblioteca_g01_reportes",
        ejemplares: "biblioteca_g01_estado_ejemplares"
    };

    // Reglas de sancion: se pueden cambiar aqui sin tocar el resto
    const REGLAS = {
        multaPorDiaRetraso: 0.25,
        diasSuspensionPorDiaRetraso: 2,
        maxDiasSuspension: 30,
        multaPorEstado: { "Dañado": 5, "Páginas faltantes": 10, "Pérdida": 25 },
        diasAvisoPrevio: 2
    };

    const ESTADOS_FISICOS = ["Buen estado", "Dañado", "Páginas faltantes", "Pérdida"];
    // Estado en que queda el ejemplar en el inventario (mismos valores del modulo Libros)
    const ESTADO_EJEMPLAR = {
        "Buen estado": "Disponible",
        "Dañado": "En reparación",
        "Páginas faltantes": "En reparación",
        "Pérdida": "Extraviado"
    };

    // ---------- utilidades ----------
    const leer = (clave) => {
        try {
            const d = JSON.parse(localStorage.getItem(clave));
            return Array.isArray(d) ? d : [];
        } catch (e) { return []; }
    };
    const guardar = (clave, lista) => localStorage.setItem(clave, JSON.stringify(lista));
    const siguienteId = (lista) => lista.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    const pad2 = (n) => String(n).padStart(2, "0");
    const aISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const hoy = () => aISO(new Date());
    const utc = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
    const diferenciaDias = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);
    const sumarDias = (iso, n) => {
        const [y, m, d] = iso.split("-").map(Number);
        return aISO(new Date(y, m - 1, d + n));
    };
    const dinero = (n) => "$" + Number(n).toFixed(2);
    const codigo = (prefijo, id) => prefijo + "-" + String(id).padStart(4, "0");
    const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
    // Simula una consulta AJAX (igual que los otros modulos)
    const simularAjax = (fn, ms = 400) => new Promise((ok) => setTimeout(() => ok(fn()), ms));

    // ---------- estado de ejemplares (punto de integracion con Libros) ----------
    const estadosEjemplares = () => {
        try { return JSON.parse(localStorage.getItem(CLAVES.ejemplares)) || {}; } catch (e) { return {}; }
    };
    const setEstadoEjemplar = (cod, estado) => {
        const mapa = estadosEjemplares();
        mapa[cod] = estado;
        localStorage.setItem(CLAVES.ejemplares, JSON.stringify(mapa));
    };

    // ---------- datos de ejemplo (solo si no hay prestamos guardados) ----------
    function semilla() {
        if (localStorage.getItem(CLAVES.prestamos) !== null) return;
        const h = hoy();
        const usuarios = [
            ["0923456781", "Carlos Mendoza"], ["0912345678", "Lucía Paredes"],
            ["0931234567", "María Torres"], ["0945678123", "Jorge Villamar"],
            ["0956781234", "Andrea Salazar"]
        ];
        const libros = [
            ["EJ-001", "Fundamentos de Ingeniería de Software"], ["EJ-002", "Sistemas de Bases de Datos"],
            ["EJ-003", "Redes de Computadoras"], ["EJ-004", "Cálculo de una Variable"],
            ["EJ-005", "Estructuras de Datos en Java"], ["EJ-006", "Don Quijote de la Mancha"]
        ];
        const lista = [];
        const patron = [0, 1, 0, 2, 0, 1, 3, 0, 4, 5];
        for (let i = 0; i < 30; i++) {
            const u = usuarios[i % 5], l = libros[patron[i % 10]];
            const ini = sumarDias(h, -(15 + i * 6));
            lista.push({ id: i + 1, identificacion: u[0], usuario: u[1], ejemplar: l[0], libro: l[1],
                fechaPrestamo: ini, fechaLimite: sumarDias(ini, 7), estado: "Devuelto" });
        }
        // [usuario, libro, dias desde el prestamo]  -> 2 vencidos, 2 por vencer, 2 vigentes
        [[0, 0, 12], [1, 1, 19], [2, 2, 6], [3, 3, 5], [4, 4, 2], [0, 5, 1]].forEach((p, i) => {
            const u = usuarios[p[0]], l = libros[p[1]];
            const ini = sumarDias(h, -p[2]);
            lista.push({ id: 31 + i, identificacion: u[0], usuario: u[1], ejemplar: l[0], libro: l[1],
                fechaPrestamo: ini, fechaLimite: sumarDias(ini, 7), estado: "Activo" });
        });
        guardar(CLAVES.prestamos, lista);
    }

    // ---------- reglas: retraso y sanciones ----------
    function calcular(prestamo, fechaDevolucion, estadoFisico) {
        const dias = Math.max(0, diferenciaDias(prestamo.fechaLimite, fechaDevolucion));
        let multa = 0, suspension = 0;
        const motivos = [];
        if (dias > 0) {
            multa += dias * REGLAS.multaPorDiaRetraso;
            suspension = Math.min(dias * REGLAS.diasSuspensionPorDiaRetraso, REGLAS.maxDiasSuspension);
            motivos.push(`Mora de ${dias} día(s)`);
        }
        const porEstado = REGLAS.multaPorEstado[estadoFisico];
        if (porEstado) {
            multa += porEstado;
            motivos.push(estadoFisico);
        }
        return { dias, multa: Math.round(multa * 100) / 100, suspension, motivo: motivos.join(" + ") };
    }

    function quitarVinculos(devId) {
        guardar(CLAVES.sanciones, leer(CLAVES.sanciones).filter((s) => s.devolucionId !== devId));
        guardar(CLAVES.incidencias, leer(CLAVES.incidencias).filter((i) => i.devolucionId !== devId));
    }

    // Genera sancion, incidencia y actualiza el inventario segun la devolucion
    function aplicarDevolucion(dev, prest) {
        const c = calcular(prest, dev.fechaDevolucion, dev.estadoFisico);
        dev.diasRetraso = c.dias;

        if (c.multa > 0) {
            const sanciones = leer(CLAVES.sanciones);
            sanciones.push({
                id: siguienteId(sanciones), devolucionId: dev.id,
                identificacion: prest.identificacion, usuario: prest.usuario,
                tipo: c.suspension > 0 ? "Multa y suspensión" : "Multa",
                motivo: c.motivo, monto: c.multa, diasSuspension: c.suspension,
                fechaInicio: dev.fechaDevolucion,
                fechaFin: c.suspension > 0 ? sumarDias(dev.fechaDevolucion, c.suspension) : "",
                estado: "Pendiente"
            });
            guardar(CLAVES.sanciones, sanciones);
        }
        if (dev.estadoFisico !== "Buen estado") {
            const incidencias = leer(CLAVES.incidencias);
            incidencias.push({
                id: siguienteId(incidencias), devolucionId: dev.id,
                ejemplar: prest.ejemplar, libro: prest.libro, tipo: dev.estadoFisico,
                descripcion: dev.observaciones || "Sin observaciones",
                fecha: dev.fechaDevolucion, estado: "Abierta"
            });
            guardar(CLAVES.incidencias, incidencias);
        }
        setEstadoEjemplar(prest.ejemplar, ESTADO_EJEMPLAR[dev.estadoFisico]);
    }

    // ---------- CRUD de devoluciones ----------
    function registrarDevolucion(prestamoId, fecha, estadoFisico, observaciones) {
        const prestamos = leer(CLAVES.prestamos);
        const prest = prestamos.find((p) => p.id === prestamoId);
        if (!prest || prest.estado !== "Activo") return null;
        const devs = leer(CLAVES.devoluciones);
        const dev = { id: siguienteId(devs), prestamoId, fechaDevolucion: fecha, estadoFisico,
            observaciones, diasRetraso: 0 };
        prest.estado = "Devuelto";
        guardar(CLAVES.prestamos, prestamos);
        aplicarDevolucion(dev, prest);
        devs.push(dev);
        guardar(CLAVES.devoluciones, devs);
        return dev;
    }

    function actualizarDevolucion(id, fecha, estadoFisico, observaciones) {
        const devs = leer(CLAVES.devoluciones);
        const dev = devs.find((d) => d.id === id);
        const prest = leer(CLAVES.prestamos).find((p) => dev && p.id === dev.prestamoId);
        if (!dev || !prest) return null;
        const previa = leer(CLAVES.sanciones).find((s) => s.devolucionId === id);
        quitarVinculos(id);
        Object.assign(dev, { fechaDevolucion: fecha, estadoFisico, observaciones });
        aplicarDevolucion(dev, prest);
        // Si la multa ya estaba pagada y el monto no cambio, se conserva como pagada
        if (previa && previa.estado === "Pagada") {
            const sanciones = leer(CLAVES.sanciones);
            const nueva = sanciones.find((s) => s.devolucionId === id);
            if (nueva && nueva.monto === previa.monto) {
                nueva.estado = "Pagada";
                guardar(CLAVES.sanciones, sanciones);
            }
        }
        guardar(CLAVES.devoluciones, devs);
        return dev;
    }

    function eliminarDevolucion(id) {
        const devs = leer(CLAVES.devoluciones);
        const dev = devs.find((d) => d.id === id);
        if (!dev) return false;
        const prestamos = leer(CLAVES.prestamos);
        const prest = prestamos.find((p) => p.id === dev.prestamoId);
        quitarVinculos(id);
        if (prest) {
            prest.estado = "Activo";
            guardar(CLAVES.prestamos, prestamos);
            setEstadoEjemplar(prest.ejemplar, "Prestado");
        }
        guardar(CLAVES.devoluciones, devs.filter((d) => d.id !== id));
        return true;
    }

    // ---------- avisos de vencimiento ----------
    function generarNotificaciones() {
        const previas = leer(CLAVES.notificaciones);
        const h = hoy();
        const nuevas = [];
        leer(CLAVES.prestamos).filter((p) => p.estado === "Activo").forEach((p) => {
            const faltan = diferenciaDias(h, p.fechaLimite);
            let tipo = null;
            if (faltan < 0) tipo = "Vencido";
            else if (faltan <= REGLAS.diasAvisoPrevio) tipo = "Por vencer";
            if (!tipo) return;
            const anterior = previas.find((n) => n.prestamoId === p.id && n.tipo === tipo);
            nuevas.push(anterior || {
                prestamoId: p.id, tipo, identificacion: p.identificacion, usuario: p.usuario,
                libro: p.libro, fechaLimite: p.fechaLimite, generada: h, estado: "Pendiente",
                mensaje: tipo === "Vencido"
                    ? `El préstamo de "${p.libro}" venció el ${p.fechaLimite}. Devuélvelo lo antes posible.`
                    : `El préstamo de "${p.libro}" vence el ${p.fechaLimite}. Recuerda devolverlo a tiempo.`
            });
        });
        nuevas.forEach((n, i) => { n.id = i + 1; });
        guardar(CLAVES.notificaciones, nuevas);
        return nuevas;
    }

    semilla();

    return {
        CLAVES, REGLAS, ESTADOS_FISICOS, ESTADO_EJEMPLAR,
        leer, guardar, hoy, sumarDias, diferenciaDias, dinero, codigo, esc, simularAjax,
        prestamos: () => leer(CLAVES.prestamos),
        devoluciones: () => leer(CLAVES.devoluciones),
        sanciones: () => leer(CLAVES.sanciones),
        incidencias: () => leer(CLAVES.incidencias),
        notificaciones: () => leer(CLAVES.notificaciones),
        calcular, registrarDevolucion, actualizarDevolucion, eliminarDevolucion, generarNotificaciones
    };
})();
