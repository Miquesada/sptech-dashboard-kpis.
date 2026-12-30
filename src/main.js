import "./style.css";
import { supabase } from "./supabase.js";

import {
  iniciarSesion,
  cerrarSesion,
  obtenerUsuario
} from "./login.js";
const app = document.getElementById("app");

const indicadores = [
  { id: 1, nombre: "Asistencia del personal", categoria: "Operaciones", meta: 98, valor: 97 },
  { id: 2, nombre: "Recorridos preventivos", categoria: "Operaciones", meta: 95, valor: 94 },
  { id: 3, nombre: "Supervisiones", categoria: "Operaciones", meta: 95, valor: 98 },
  { id: 4, nombre: "Protocolos de seguridad", categoria: "Seguridad", meta: 98, valor: 96 },
  { id: 5, nombre: "Control de accesos", categoria: "Seguridad", meta: 98, valor: 99 },
  { id: 6, nombre: "Disponibilidad tecnológica", categoria: "Tecnología", meta: 99, valor: 97 },
  { id: 7, nombre: "Efectividad del monitoreo", categoria: "Monitoreo", meta: 95, valor: 96 },
  { id: 8, nombre: "Rondas virtuales", categoria: "Monitoreo", meta: 97, valor: 94 },
  { id: 9, nombre: "Mantenimientos preventivos", categoria: "Tecnología", meta: 95, valor: 92 },
  { id: 10, nombre: "Cumplimiento de reportes", categoria: "Gestión", meta: 98, valor: 99 },
  { id: 11, nombre: "Capacitación del personal", categoria: "Gestión", meta: 95, valor: 93 },
  { id: 12, nombre: "Satisfacción del cliente", categoria: "Gestión", meta: 90, valor: 94 },
  { id: 13, nombre: "Planes de acción", categoria: "Gestión", meta: 90, valor: 88 },
  { id: 14, nombre: "Disponibilidad de cámaras", categoria: "Tecnología", meta: 99, valor: 98 },
  { id: 15, nombre: "Disponibilidad de videoportería", categoria: "Tecnología", meta: 99, valor: 99 },
  { id: 16, nombre: "Cumplimiento de SLA", categoria: "Tecnología", meta: 98, valor: 96 }
];

const clientes = [
  "Condominio Demo Norte",
  "Condominio Demo Sur"
];

const almacenamiento = "sptech-kpis-demo-v1";

function datosIniciales() {
  return clientes.flatMap((cliente, indice) =>
    indicadores.map(kpi => ({
      ...kpi,
      cliente,
      valor: Math.max(
        0,
        Math.min(100, kpi.valor - indice * 3)
      )
    }))
  );
}

function cargarDatos() {
  try {
    const guardados = JSON.parse(localStorage.getItem(almacenamiento));

    if (
      Array.isArray(guardados) &&
      guardados.length === clientes.length * indicadores.length &&
      guardados.every(
        r => clientes.includes(r.cliente) &&
        indicadores.some(k => k.id === r.id) &&
        Number.isFinite(r.valor) &&
        Number.isFinite(r.meta)
      )
    ) {
      return guardados;
    }
  } catch {
    // Restaurar datos demostrativos si el almacenamiento no es válido.
  }

  return datosIniciales();
}

let datos = cargarDatos();

function guardar() {
  try {
    localStorage.setItem(almacenamiento, JSON.stringify(datos));
  } catch {
    alert("No fue posible guardar los cambios en este navegador.");
  }
}

function estado(kpi) {
  if (kpi.valor === null || !Number.isFinite(kpi.valor)) {
    return "gris";
  }

  if (kpi.valor >= kpi.meta) return "verde";
  if (kpi.valor >= kpi.meta - 5) return "amarillo";

  return "rojo";
}

function textoEstado(valor) {
  return {
    verde: "Cumple",
    amarillo: "En riesgo",
    rojo: "Incumple",
    gris: "Sin datos"
  }[valor];
}

app.innerHTML = `
  <header class="encabezado">
    <div>
      <h1>SP<span>TECH</span></h1>
      <p>Tecnología que protege y conecta</p>
    </div>
    <div class="etiqueta">ENTORNO DEMOSTRATIVO</div>
  </header>

  <main class="contenedor">

    <section class="titulo">
      <h2>Dashboard Gerencial de KPIs</h2>
      <p>Control de desempeño operativo y tecnológico</p>
    </section>

    <section class="filtros">

      <label>
        Cliente
        <select id="cliente">
          <option value="todos">Todos los clientes</option>
          ${clientes.map(c => `<option value="${c}">${c}</option>`).join("")}
        </select>
      </label>

      <label>
        Categoría
        <select id="categoria">
          <option value="todas">Todas</option>
          <option>Operaciones</option>
          <option>Seguridad</option>
          <option>Tecnología</option>
          <option>Monitoreo</option>
          <option>Gestión</option>
        </select>
      </label>

      <label>
        Estado
        <select id="estado">
          <option value="todos">Todos</option>
          <option value="verde">Verde</option>
          <option value="amarillo">Amarillo</option>
          <option value="rojo">Rojo</option>
          <option value="gris">Sin datos</option>
        </select>
      </label>

      <button id="restablecer">Restablecer filtros</button>

    </section>

    <section id="resumen" class="tarjetas"></section>

    <section class="panel">
      <h3>Cumplimiento por categoría</h3>
      <div id="graficos"></div>
    </section>

    <section class="panel">
      <div class="barra-titulo">
        <h3>Detalle de indicadores</h3>
        <button id="exportar">Descargar CSV</button>
      </div>

      <div class="tabla-contenedor">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Indicador</th>
              <th>Categoría</th>
              <th>Resultado</th>
              <th>Meta</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody id="tabla"></tbody>
        </table>
      </div>
    </section>

    <footer>
      SP Tech | Dashboard Gerencial de KPIs
      <br>
      Información demostrativa, no utilizar para decisiones operativas.
    </footer>

  </main>
`;

const $ = id => document.getElementById(id);

function filtrar() {
  return datos.filter(kpi => {
    const cliente = $("cliente").value;
    const categoria = $("categoria").value;
    const filtroEstado = $("estado").value;

    return (
      (cliente === "todos" || kpi.cliente === cliente) &&
      (categoria === "todas" || kpi.categoria === categoria) &&
      (filtroEstado === "todos" || estado(kpi) === filtroEstado)
    );
  });
}

function crearTarjeta(titulo, valor, clase) {
  const tarjeta = document.createElement("article");
  tarjeta.className = `tarjeta ${clase}`;

  const etiqueta = document.createElement("p");
  etiqueta.textContent = titulo;

  const numero = document.createElement("strong");
  numero.textContent = valor;

  tarjeta.append(etiqueta, numero);

  return tarjeta;
}

function renderizar() {
  const registros = filtrar();

  const resumen = $("resumen");
  resumen.replaceChildren();

  resumen.append(
    crearTarjeta("Indicadores", registros.length, "azul"),
    crearTarjeta("Cumplen", registros.filter(r => estado(r) === "verde").length, "verde"),
    crearTarjeta("En riesgo", registros.filter(r => estado(r) === "amarillo").length, "amarillo"),
    crearTarjeta("Incumplen", registros.filter(r => estado(r) === "rojo").length, "rojo")
  );

  const tabla = $("tabla");
  tabla.replaceChildren();

  registros.forEach(kpi => {
    const fila = document.createElement("tr");

    [
      kpi.cliente,
      kpi.nombre,
      kpi.categoria,
      `${kpi.valor}%`,
      `${kpi.meta}%`
    ].forEach(valor => {
      const celda = document.createElement("td");
      celda.textContent = valor;
      fila.append(celda);
    });

    const celdaEstado = document.createElement("td");
    const insignia = document.createElement("span");

    insignia.className = `semaforo ${estado(kpi)}`;
    insignia.textContent = textoEstado(estado(kpi));

    celdaEstado.append(insignia);
    fila.append(celdaEstado);

    const celdaAccion = document.createElement("td");
    const boton = document.createElement("button");

    boton.textContent = "Editar";
    boton.addEventListener("click", () => editar(kpi));

    celdaAccion.append(boton);
    fila.append(celdaAccion);

    tabla.append(fila);
  });

  const graficos = $("graficos");
  graficos.replaceChildren();

  const categorias = [...new Set(registros.map(r => r.categoria))];

  categorias.forEach(categoria => {
    const grupo = registros.filter(r => r.categoria === categoria);

    const cumplimiento = Math.round(
      grupo.filter(r => estado(r) === "verde").length /
      grupo.length * 100
    );

    const bloque = document.createElement("div");
    bloque.className = "grafico";

    const titulo = document.createElement("div");
    titulo.className = "grafico-titulo";
    titulo.textContent = `${categoria}: ${cumplimiento}%`;

    const barra = document.createElement("div");
    barra.className = "barra";

    const progreso = document.createElement("div");
    progreso.className = "progreso";
    progreso.style.width = `${cumplimiento}%`;

    barra.append(progreso);
    bloque.append(titulo, barra);
    graficos.append(bloque);
  });

  if (!registros.length) {
    graficos.textContent = "No existen resultados para los filtros seleccionados.";
  }
}

function editar(kpi) {
  const nuevo = prompt(
    `Nuevo resultado para ${kpi.nombre} (0 a 100):`,
    kpi.valor
  );

  if (nuevo === null) return;

  if (nuevo.trim() === "") {
    alert("Debe ingresar un valor.");
    return;
  }

  const valor = Number(nuevo);

  if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
    alert("Ingrese un número entre 0 y 100.");
    return;
  }

  kpi.valor = valor;

  guardar();
  renderizar();
}

function exportarCSV() {
  const encabezados = [
    "Cliente",
    "Indicador",
    "Categoría",
    "Resultado",
    "Meta",
    "Estado"
  ];

  const filas = filtrar().map(kpi => [
    kpi.cliente,
    kpi.nombre,
    kpi.categoria,
    kpi.valor,
    kpi.meta,
    textoEstado(estado(kpi))
  ]);

  const contenido = [encabezados, ...filas]
    .map(fila => fila.map(valor =>
      `"${String(valor).replace(/"/g, '""')}"`
    ).join(";"))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + contenido],
    { type: "text/csv;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = "SPTECH_Indicadores_Demo.csv";
  enlace.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

["cliente", "categoria", "estado"].forEach(id => {
  $(id).addEventListener("change", renderizar);
});

$("restablecer").addEventListener("click", () => {
  $("cliente").value = "todos";
  $("categoria").value = "todas";
  $("estado").value = "todos";

  renderizar();
});

$("exportar").addEventListener("click", exportarCSV);

renderizar();
