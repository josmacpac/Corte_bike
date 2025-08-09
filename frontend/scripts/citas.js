document.addEventListener("DOMContentLoaded", () => {
    // ===============================
  // Funciones principales 
  // ===============================

cargarCitasPendientes();


    // ===============================
  // Secure Fetch con token
  // ===============================
  async function secureFetch(url, options = {}) {
    const token = localStorage.getItem("token");

    options.headers = {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    try {
      const res = await fetch(url, options);
      if (res.status === 401) {
        mostrarMensajeExpirado();
        return null;
      }
      return res;
    } catch (error) {
      console.error("Error de red en secureFetch:", error);
      mostrarMensajeExpirado();
      return null;
    }
  }

  // ===============================
  // Obtener horarios disponibles
  // ===============================
  async function horariosDisponibles() {
    const inputFecha = document.getElementById("fecha-cita");
    const selectorHorarios = document.getElementById("horas-disponibles");

    inputFecha.addEventListener("change", async () => {
      const fecha = inputFecha.value;
      if (!fecha) return;

      try {
        const res = await secureFetch(`http://localhost:5000/api/citas/horarios_disponibles?fecha=${fecha}`, {
          method: "GET",
        });
        if (!res || !res.ok) return;

        const listaHorarios = (await res.json()).disponibles;
        selectorHorarios.innerHTML = '<option value="">Selecciona una hora</option>';

        if (listaHorarios.length === 0) {
          const option = document.createElement("option");
          option.value = "";
          option.textContent = "No hay horarios disponibles";
          selectorHorarios.appendChild(option);
          return;
        }

        listaHorarios.forEach((horario) => {
          const option = document.createElement("option");
          option.value = horario;
          option.textContent = horario;
          selectorHorarios.appendChild(option);
        });
      } catch (error) {
        console.error("Error al cargar horarios:", error);
      }
    });
  }

  horariosDisponibles();

  // ===============================
  // Decodificar token
  // ===============================
  function obtenerIdToken(token) {
    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJSON = atob(payloadBase64);
      const payload = JSON.parse(payloadJSON);
      return payload.id || payload.user_id || payload.sub || null;
    } catch (error) {
      console.error("Error al decodificar el token:", error);
      return null;
    }
  }

  // ===============================
  // Registro nueva cita
  // ===============================
  const form = document.getElementById("form-nueva-cita");
  if (form) {
    form.addEventListener("submit", registroCita);
  }

  async function registroCita(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    if (!token) return mostrarMensajeExpirado();

    const fechaCita= document.getElementById("fecha-cita").value
    const horarioCita= document.getElementById("horas-disponibles").value
    const fechaHoraCita = `${fechaCita}T${horarioCita}:00`;

    const data = {
      idUsuario: obtenerIdToken(token),
      cantidadBicis: document.getElementById("cantidad_bici").value,
      fechaHoraCita,
      tipoMantenimiento: document.getElementById("tipo_mantenimiento").value,
      descripcionCita: document.getElementById("descripcion").value,
    };

    console.log(data);

    try {
      const res = await fetch("http://localhost:5000/api/citas/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const resultado = await res.json();
      if (!res.ok) throw new Error(resultado.error || "Error al registrar cita");

      const mensajeExito = document.getElementById("mensaje-exito");
      if (mensajeExito) {
       const fechaEntrega = new Date(resultado.fecha_entrega).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short"
  });

  mensajeExito.innerHTML = `
    ✅ Cita registrada con éxito.<br>
    <strong>Número de cita:</strong> ${resultado.idCita}<br>
    <strong>Fecha estimada de entrega:</strong> ${fechaEntrega}
  `;
  mensajeExito.classList.remove("d-none");

      }

      setTimeout(() => {
        const modal = bootstrap.Modal.getInstance(document.getElementById("modalNuevaCita"));
        if (modal) modal.hide();

        if (mensajeExito) mensajeExito.classList.add("d-none");
        // Limpiar formulario
  const form = document.getElementById("form-nueva-cita");
  if (form) form.reset();
      }, 5000);
    } catch (error) {
      console.error("Error en el registro:", error);
      const mensajeDiv = document.getElementById("mensaje-error");
      if (mensajeDiv) {
        mensajeDiv.textContent = error.message || "Ocurrió un error al registrar la cita.";
        mensajeDiv.classList.remove("d-none");
      }
    }
  }
 // ===============================
  // Cargar citas pendientes
  // ===============================

  async function cargarCitasPendientes() {
  try {
    const res = await secureFetch(`http://localhost:5000/api/citas/mis_citas`, {
      method: "GET",
    });

    if (!res.ok) throw new Error("No se pudo cargar citas");

    const citas = await res.json();
    const listadoCitasPendientes = document.getElementById("tablaCitas");
    listadoCitasPendientes.innerHTML = ""; // limpiar antes de agregar

    citas.forEach((cita) => {
      const fila = document.createElement("tr");

      fila.innerHTML = `
        <td>${cita.id}</td>
        <td>${new Date(cita.fecha_entrega).toLocaleString()}</td>
        <td>${cita.estado}</td>
      `;

      listadoCitasPendientes.appendChild(fila);
    });
  } catch (error) {
    console.error("Error al procesar citas:", error);
  }
}



});
