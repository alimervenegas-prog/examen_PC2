const SUPABASE_URL = "https://bzdijnzfaspsapgzenkg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ZTEKLBZBEVE8XONE3Xzj5w_Gd0Y6X_W";
const { createClient } = window.supabase;
const _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.getElementById('scholarship-form');
const selectSexo = document.getElementById('sexo');
const selectGrado = document.getElementById('grado');
const selectCarrera = document.getElementById('carrera');
const selectModalidad = document.getElementById('modalidad');
const filterSexo = document.getElementById('filter-sexo');
const listadoTbody = document.getElementById('postulantes-tbody');
const toastNotification = document.getElementById('toast-notification');

document.addEventListener('DOMContentLoaded', async () => {
    await cargarCatalogosDesdeSupabase();
    await listarPostulantesInscritos();
    filterSexo.addEventListener('change', listarPostulantesInscritos);
});

// 1. CARGA DINÁMICA DE LOS VALORES (SELECTS) DESDE SUPABASE
async function cargarCatalogosDesdeSupabase() {
    try {
        const [resSexos, resGrados, resCarreras, resModalidades] = await Promise.all([
            _supabase.from('sexos').select('*'),
            _supabase.from('grados_academicos').select('*'),
            _supabase.from('carreras_interes').select('*'),
            _supabase.from('modalidades_estudio').select('*')
        ]);

        if (resSexos.error || resGrados.error || resCarreras.error || resModalidades.error) {
            throw new Error("Error obteniendo catálogos");
        }

        selectSexo.innerHTML = '<option value="" disabled selected>Selecciona tu sexo...</option>';
        selectGrado.innerHTML = '<option value="" disabled selected>Selecciona tu grado actual...</option>';
        selectCarrera.innerHTML = '<option value="" disabled selected>Selecciona carrera de interés...</option>';
        selectModalidad.innerHTML = '<option value="" disabled selected>Selecciona modalidad...</option>';

        // Guardamos el ID numérico en el valor de cada opción
        resSexos.data.forEach(item => {
            selectSexo.add(new Option(item.nombre, item.id));
            filterSexo.add(new Option(item.nombre, item.id)); // Filtro oficial
        });
        resGrados.data.forEach(item => selectGrado.add(new Option(item.nombre, item.id)));
        resCarreras.data.forEach(item => selectCarrera.add(new Option(item.nombre, item.id)));
        resModalidades.data.forEach(item => selectModalidad.add(new Option(item.nombre, item.id)));

    } catch (err) {
        lanzarToast("Error de conexión al cargar catálogos dinámicos.", "error");
    }
}

// 2. ENVIAR FORMULARIO (POST)
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
        nombres: document.getElementById('nombres').value,
        apellidos: document.getElementById('apellidos').value,
        dni: document.getElementById('dni').value,
        correo: document.getElementById('correo').value,
        celular: document.getElementById('celular').value,
        edad: parseInt(document.getElementById('edad').value),
        institucion_educativa: document.getElementById('institucion').value,
        promedio_academico: parseFloat(document.getElementById('promedio').value),
        sexo_id: parseInt(selectSexo.value),
        grado_academico_id: parseInt(selectGrado.value),
        carrera_interes_id: parseInt(selectCarrera.value),
        modalidad_estudio_id: parseInt(selectModalidad.value),
        observaciones: document.getElementById('observaciones').value || null
    };

    try {
        const { error } = await _supabase.from('postulantes').insert([payload]);
        if (error) throw error;

        lanzarToast("¡Inscripción registrada con éxito en Supabase!", "success");
        form.reset();
        await listarPostulantesInscritos();
    } catch (err) {
        lanzarToast(`Error de registro: ${err.message}`, "error");
    }
});

// 3. CONSUMO DE REGISTROS (GET) TRAYENDO NOMBRES DE RELACIONES
async function listarPostulantesInscritos() {
    try {
        let query = _supabase.from('postulantes').select(`
            *,
            sexos (nombre),
            grados_academicos (nombre),
            carreras_interes (nombre),
            modalidades_estudio (nombre)
        `);

        const sexoFiltradoId = filterSexo.value;
        if (sexoFiltradoId !== "ALL") {
            query = query.eq('sexo_id', parseInt(sexoFiltradoId));
        }

        const { data: postulantes, error } = await query;
        if (error) throw error;

        listadoTbody.innerHTML = "";

        if (postulantes.length === 0) {
            listadoTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:20px;">No hay postulantes registrados aún.</td></tr>`;
            return;
        }

        postulantes.forEach(p => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
                <td>
                    <span class="text-bold-premium">${p.nombres} ${p.apellidos}</span>
                    <span class="text-subtle"><i class="fa-solid fa-school"></i> ${p.institucion_educativa}</span>
                </td>
                <td><code style="color: #67e8f9; font-weight:600;">${p.dni}</code></td>
                <td>
                    <span class="text-bold-premium" style="font-size:0.9rem;">${p.celular}</span>
                    <span class="text-subtle">${p.correo}</span>
                </td>
                <td>
                    <span class="text-bold-premium" style="color: #a5b4fc;">${p.carreras_interes ? p.carreras_interes.nombre : '—'}</span>
                    <span class="text-subtle">Grado: ${p.grados_academicos ? p.grados_academicos.nombre : '—'} (Prom: ${p.promedio_academico})</span>
                </td>
                <td>
                    <span class="pill-tag">${p.modalidades_estudio ? p.modalidades_estudio.nombre : '—'}</span>
                    <span class="text-subtle">Género: ${p.sexos ? p.sexos.nombre : '—'} / Edad: ${p.edad}</span>
                </td>
            `;
            listadoTbody.appendChild(fila);
        });
    } catch (err) {
        console.error("Fallo de renderizado GET:", err.message);
    }
}

function lanzarToast(mensaje, tipo) {
    toastNotification.textContent = mensaje;
    toastNotification.className = `toast ${tipo}`;
    setTimeout(() => { toastNotification.className = "toast hidden"; }, 4500);
}