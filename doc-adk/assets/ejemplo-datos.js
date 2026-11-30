/* ============================================================================
   datos.js — TODO lo específico de UN agente vive aquí. assets/motor.html (skill doc-adk) es el motor: no se toca.

   EJEMPLO DE REFERENCIA de la skill doc-adk: agente «Descuentos anticipados» (datos de personas FICTICIOS).
   Para documentar otro agente: escribe docs/documentacion/datos.js siguiendo reference/01-esquema-datos.md
   y ensambla con scripts/ensamblar.py.

   Regla de oro: cada afirmación sale del código o del README del agente. Lo que no se pudo
   comprobar contra el sistema real se marca `ilustrativo: true` y el motor lo avisa en pantalla.
   ============================================================================ */
(function () {
  "use strict";

  /* ---------- datos de ejemplo (FICTICIOS) que usa el recorrido de un estudiante ---------- */
  const CED = "1012345678";
  const CONVENIO = "INDUSTRIAS EJEMPLO S.A.S.";
  const fila = {
    id: 4821, num_identificacion: CED, dir_email: "estudiante.ejemplo@example.com",
    dir_email_per: "estudiante.ejemplo@correo.example", tel_celular: "3001234567", cod_periodo: "26P04",
  };
  const orden = {
    order: 7001234, period: "26P04", description: "DERECHOS ACADEMICOS", modeGroup: "Virtual", modeCode: 3,
    orderDate: "2026-11-20", dueDate: "2026-12-15", discountValue: 0, unitCode: "B01",
    academicProgram: "ADMINISTRACION DE EMPRESAS", document: CED, mobilePhone: "3001234567",
    emailAddress: "estudiante.ejemplo@example.com", personalEmailAddress: "estudiante.ejemplo@correo.example",
    fullName: "ESTUDIANTE EJEMPLO",
  };
  const catalogo = {
    agreementId: 118, code: "IND-EJ", partnerLegalName: CONVENIO, name: "Industrias Ejemplo", discount: 15,
    average: 3.5, startDate: "2026-01-01", endDate: "2027-06-30", concept: 12, cause: 4, modalityCode: 3,
    benefitTypeName: "Convenio empresarial",
  };
  const formulario = {
    modality: "Virtual", studentAverage: 4.2, allianceName: CONVENIO, program: "ADMINISTRACION DE EMPRESAS",
    allianceAverage: 3.5, headquarters: "B01", allianceValidity: "2027-06-30", orderDocument: CED,
    allianceNoteReason: 4, orderPeriod: "26P04", isOlderStudent: "0", mobilePhoneNumber: "3001234567",
    orderNumber: 7001234, identificationNumber: CED, allianceDiscount: 15,
    institutionalEmail: "estudiante.ejemplo@example.com", fullName: "ESTUDIANTE EJEMPLO",
    personalEmail: "estudiante.ejemplo@correo.example", allianceNoteConcept: 12,
  };
  const claveLock = "descuentos_anticipados_idempotency/<HMAC(26P04 + cédula)>";

  /* ---------- pasos reutilizables: cada escenario los compone y cambia solo lo que difiere ---------- */
  const P = {
    fila: {
      etapa: "entrada", tipo: "local", titulo: "Toma a un estudiante de la lista",
      explica: "El «buscador» ya trajo de App Experience la lista de estudiantes con orden de pago del período 26P04. El «evaluador» los revisa de uno en uno (hasta 4 a la vez). Este es el recorrido de UNO de ellos.",
      dato: fila, datoTitulo: "Fila del estudiante (la entrega el buscador)",
      decision: { tipo: "sigue", texto: "Cédula válida (5 a 15 dígitos): sigue." },
    },
    candado: {
      etapa: "candado", real: true, tipo: "llamada", ep: "firestore.leer",
      titulo: "¿Alguien ya procesó a este estudiante?",
      explica: "Solo cuando se aplica de verdad. Mira el «cuaderno de ya hecho» (Firestore). Si ya está hecho, o lo tiene otra corrida, lo salta sin gastar llamadas.",
      url: claveLock, req: { operacion: "leer_estado", documento: claveLock },
      status: "—", res: "El documento no existe → nadie lo ha tocado",
      decision: { tipo: "sigue", texto: "Libre: sigue." },
    },
    crm: {
      etapa: "crm", tipo: "llamada", ep: "crm.buscar",
      titulo: "¿Qué convenio tiene anotado en el CRM?",
      explica: "El CRM es la fuente de verdad de a qué convenio pertenece el estudiante. Se busca el contacto por su cédula.",
      url: "/Contacts/search?criteria=(N_mero_de_identificaci_n1:equals:" + CED + ")",
      req: null, status: 200,
      res: { data: [{ id: "5059000000123456", Full_Name: "ESTUDIANTE EJEMPLO", Estado: "Activo", Convenio1: { name: CONVENIO, id: "5059000000654321" } }] },
      decision: { tipo: "sigue", texto: "Convenio registrado: «" + CONVENIO + "»." },
    },
    orden: {
      etapa: "orden", tipo: "llamada", ep: "alianzas.ordenes",
      titulo: "¿Tiene orden de matrícula en este período?",
      explica: "Se piden sus órdenes y se elige la del período que se procesa (no la más reciente de cualquiera): debe ser de derechos académicos o mixta, sin descuento previo.",
      url: "/api/v1/student/enrollment-orders",
      req: { identificationType: "C", identificationNumber: CED }, status: 200, res: { data: [orden] },
      decision: { tipo: "sigue", texto: "Orden 7001234 de derechos académicos, sin descuento previo, modalidad Virtual." },
    },
    catalogo: {
      etapa: "catalogo", tipo: "llamada", ep: "alianzas.catalogo",
      titulo: "¿El convenio existe en el catálogo?",
      explica: "Se busca en el catálogo de convenios por el nombre que dio el CRM, la modalidad y el período. El nombre COMPLETO debe coincidir: compartir una palabra no basta.",
      url: "/api/v1/student/academic-alliances",
      req: { term: CONVENIO, modeCode: 3, modeGroup: "Virtual", orderPeriod: "26P04" }, status: 200, res: { data: [catalogo] },
      decision: { tipo: "sigue", texto: "Un solo convenio con el nombre completo igual: 15 % de descuento, promedio mínimo 3.5." },
    },
    vigencia: {
      etapa: "vigencia", tipo: "local", titulo: "¿El convenio está vigente hoy?",
      explica: "No necesita llamadas: compara las fechas del convenio con la de hoy en Colombia (UTC-5). Un convenio que vence hoy sigue vigente hasta las 24:00.",
      dato: { hoy_colombia: "2026-11-30", startDate: "2026-01-01", endDate: "2027-06-30", resultado: "cumple" }, datoTitulo: "La comparación",
      decision: { tipo: "sigue", texto: "Vigente: sigue." },
    },
    previo: {
      etapa: "previo", tipo: "llamada", ep: "alianzas.previo",
      titulo: "¿Ya tiene otro convenio aplicado?",
      explica: "Si ya tiene un convenio aplicado, no se le pone otro (el SENA se renueva y es la excepción).",
      url: "/api/v1/student/previous-academic-alliance/" + CED, req: null, sinCuerpo: "Sin cuerpo: la cédula va en la URL", status: 404, res: "(cuerpo vacío o JSON de negocio)",
      decision: { tipo: "sigue", texto: "404 de negocio = «nunca tuvo uno»: sigue." },
    },
    antiguo: {
      etapa: "app360", tipo: "llamada", ep: "app360.antiguo",
      titulo: "¿Es estudiante nuevo o antiguo?",
      explica: "App360 lo dice. Importa porque a un estudiante antiguo el guardado le exige promedio y correo institucional.",
      url: "/student/is-older-student", req: { identificationType: "CC", identificationNumber: CED }, status: 200, res: { isOlderStudent: false },
      decision: { tipo: "sigue", texto: "Estudiante nuevo." },
    },
    programas: {
      etapa: "app360", tipo: "llamada", ep: "app360.programas",
      titulo: "¿En qué programas está?",
      explica: "El convenio exige promedio mínimo (3.5), así que hay que saber su promedio. Primero se miran sus programas activos.",
      url: "/student/student-programs", req: { identificationType: "CC", identificationNumber: CED }, status: 200,
      res: [{ studentProgramId: 9001, status: "ACTIVO", curriculumName: "ADMINISTRACION DE EMPRESAS", unitName: "SEDE B01" }],
      decision: { tipo: "sigue", texto: "Un programa activo: se pide su promedio." },
    },
    promedio: function (valor, ok) {
      return {
        etapa: "app360", tipo: "llamada", ep: "app360.promedio",
        titulo: "¿Cuál es su promedio acumulado?",
        explica: "Se toma el promedio del período más reciente del programa activo. Si hubiera varios programas activos con notas, no se adivina cuál usar.",
        url: "/student/dashboard/cumulative-average", req: { studentProgramId: 9001, identificationNumber: CED }, status: 200,
        res: [{ academicPeriod: "2026-2", cumulativeAverage: valor }],
        decision: ok
          ? { tipo: "sigue", texto: "Promedio " + valor + " ≥ mínimo 3.5: cumple." }
          : { tipo: "para", codigo: "promedio_insuficiente", grupo: "no_aplica", texto: "Promedio " + valor + " < mínimo 3.5: no cumple." },
      };
    },
    formulario: {
      etapa: "guardar", tipo: "local", titulo: "Arma el formulario del descuento",
      explica: "Con lo que juntó de cada sistema arma el formulario que se enviará. Los datos de contacto salen de la orden y, si ella no los trae, de la fila del estudiante.",
      dato: formulario, datoTitulo: "Formulario (19 campos; los vacíos se omiten)",
      decision: { tipo: "sigue", codigo: "aplicable", grupo: "aplicable", texto: "Resultado de la evaluación: APLICABLE." },
    },
    reclamar: {
      etapa: "guardar", real: true, tipo: "llamada", ep: "firestore.reclamar",
      titulo: "Reserva el candado antes de enviar",
      explica: "Antes de crear nada, reclama el candado de este estudiante en este período y deja constancia de que va a enviar. Si Firestore no responde, NO se aplica nada: sin candado no hay descuento.",
      url: claveLock, req: { operacion: "claim → mark_sending", status: "processing → sending" }, status: "—",
      res: "Candado reservado",
      decision: { tipo: "sigue", texto: "Candado en «sending»: puede enviar." },
    },
    guardar: function (res, status, decision) {
      return {
        etapa: "guardar", real: true, tipo: "llamada", ep: "alianzas.guardar",
        titulo: "Crea el descuento en el sistema financiero",
        explica: "El único paso que NO se puede deshacer: crea y aprueba el descuento. Solo cuenta como aplicado si la respuesta trae un número de ticket.",
        url: "/api/v1/student-adk/save-academic-alliance", req: formulario, formato: "form", status: status, res: res, decision: decision,
      };
    },
    cerrar: function (resultado, ticket, texto, extra) {
      return Object.assign({
        etapa: "guardar", real: true, tipo: "llamada", ep: "firestore.cerrar",
        titulo: "Anota en el cuaderno lo que pasó de verdad",
        explica: "Cierra el candado con el resultado real. Así el mismo estudiante no se vuelve a procesar y queda la lista de a quién se le aplicó qué.",
        url: claveLock, req: { status: "done", resultado: resultado, ticketId: ticket, httpStatus: 200, periodo: "26P04", sinuId: 4821 },
        status: "—", res: "Candado cerrado",
        decision: { tipo: "fin", texto: texto },
      }, extra || {});
    },
  };
  const final = function (codigo, grupo, texto, consecuencia) {
    return { tipo: "fin", codigo: codigo, grupo: grupo, texto: texto, consecuencia: consecuencia };
  };

  /* ====================================================================================== */
  window.AGENTE = {

    meta: {
      nombre: "Descuentos anticipados",
      repo: "agent-descuentos-anticipados",
      sujeto: { uno: "estudiante", varios: "estudiantes", art: "un" },
      frase: "Revisa, estudiante por estudiante, quién tiene derecho a un descuento por convenio en un período, se lo aplica y avisa cuando termina.",
      fraseTecnica: "Agente ADK (pipeline secuencial, sin LLM) en Cloud Run: lee de App Experience los estudiantes con orden de pago de un período, decide su convenio con Zoho CRM y las APIs de CUN, guarda el descuento con idempotencia en Firestore y notifica el fin de período.",
      stack: ["Google ADK 2.5.0", "Python 3.11", "Cloud Run", "Firestore"],
      dispara: { nombre: "Quien lo llama", detalle: "App Experience, un script o Pub/Sub", entrada: "{\"period\": \"26P04\"}" },
      servicios: { dev: "adk-descuentos-anticipados-dev", prod: "adk-descuentos-anticipados-prod" },
      fuente: { commit: "7900e10", fecha: "2026-11-25", detalle: "README.md, CLAUDE.md y agents/descuentos_anticipados/tools/*.py" },
      estado: [
        { texto: "Dev: aplica y avisa contra QA", tono: "warn" },
        { texto: "Dev abierto: sin token", tono: "warn" },
        { texto: "Prod: sin desplegar", tono: "neutral" },
        { texto: "Sin LLM: reglas fijas", tono: "info" },
        { texto: "No conectado al categorizador", tono: "neutral" },
      ],
      garantias: [
        { icono: "🔒", titulo: "Por defecto no toca nada", texto: "Aplicar y avisar arrancan apagados («en seco»): el agente solo lee y cuenta." },
        { icono: "🧾", titulo: "Nadie lo recibe dos veces", texto: "Cada estudiante y período tiene un «candado» en Firestore: repetir una corrida no duplica nada." },
        { icono: "🛑", titulo: "Ante la duda, no aplica", texto: "Si un dato no se puede leer o un sistema falla, el estudiante no recibe el descuento y queda anotado." },
        { icono: "🙈", titulo: "No saca datos personales", texto: "Lo que devuelve son conteos. Cédulas y correos viven solo en memoria durante la corrida." },
      ],
      analogia: {
        titulo: "Piénsalo como un auxiliar de cartera muy cuidadoso",
        texto: "Recibe la lista de estudiantes que ya tienen su recibo de matrícula del período. Toma uno por uno: busca en la libreta de contactos a qué convenio pertenece, mira su recibo, comprueba en el catálogo que ese convenio exista, esté vigente y que el estudiante cumpla el promedio, y que no tenga ya otro descuento. Si TODO cuadra, sella el descuento y anota en un cuaderno «ya hecho» para no repetirlo jamás. Si algo no cuadra o algún sistema falla, no inventa: no aplica nada y lo deja anotado. Al terminar todo el período, manda un solo aviso a App Experience.",
      },
    },

    /* ------------------------------------------------------------------ pipeline ----- */
    pipeline: [
      {
        id: "receptor", nombre: "Receptor", icono: "📥", corto: "Recibe el período y revisa que esté bien escrito.",
        simple: "Recibe el pedido («procesa el período 26P04») y comprueba que venga bien escrito.",
        tecnica: "Lee period, offset y after_id del mensaje del /run, del state_delta o del estado de la sesión (gana el mensaje). Normaliza (' 26p04 ' → 26P04) y deja periodo, desde y desde_id. Reescribe todo en cada corrida: una sesión reutilizada no arrastra la anterior.",
        servicios: [], lee: ["mensaje del /run", "state_delta", "estado de la sesión"], escribe: ["periodo", "desde", "desde_id", "error"],
        fallo: "Si falta el período, no parece un código o offset/after_id no son enteros: escribe state.error y los pasos siguientes se saltan. No llama a ningún servicio.",
      },
      {
        id: "buscador", nombre: "Buscador", icono: "🔎", corto: "Trae de App Experience la lista de estudiantes del período.",
        simple: "Va a App Experience y trae la lista de estudiantes que tienen orden de pago en ese período.",
        tecnica: "Login con el usuario técnico del agente y GET paginado de agreement-students (6 páginas en paralelo si la API anuncia total). Falla cerrado: nunca entrega una lista recortada.",
        servicios: ["appexp"], lee: ["periodo"], escribe: ["temp:estudiantes", "busqueda_estudiantes"],
        fallo: "Una página caída, una lista incompleta, repetida o con cédulas irreconocibles es un «error» con el motivo, no un período con menos estudiantes.",
      },
      {
        id: "evaluador", nombre: "Evaluador", icono: "⚖️", corto: "Revisa a cada uno: convenio, orden, vigencia y promedio. Solo mira.",
        simple: "Decide a cada estudiante qué convenio le toca y si cumple los requisitos. Solo mira: no cambia nada en ningún sistema.",
        tecnica: "Por estudiante (concurrencia 4): lectura previa del candado → CRM → orden del período → catálogo → vigencia → convenio previo → App360. Resultado: aplicable, no_aplica, revision_manual o error_tecnico. Solo lee. Procesa una «ventana» de la lista (100 por defecto).",
        servicios: ["crm", "alianzas", "app360", "firestore"], lee: ["temp:estudiantes", "periodo", "desde / desde_id"], escribe: ["temp:decisiones_descuentos", "evaluacion_descuentos"],
        fallo: "Un fallo técnico de un sistema nunca se toma por «sin convenio»: queda como error_tecnico de esa etapa y se reintenta en otra corrida. Tras 10 fallos seguidos de una misma etapa, se detiene.",
      },
      {
        id: "aplicador", nombre: "Aplicador", icono: "💾", corto: "Crea el descuento a quien cumple. Por defecto solo cuenta.",
        simple: "Crea el descuento a quienes sí les toca. Por defecto NO lo crea: solo cuenta a quién se lo aplicaría («en seco»).",
        tecnica: "Con DESCUENTOS_APLICAR apagado (default) solo cuenta. Encendido: por cada aplicable, claim del candado → POST save-academic-alliance → cierre del candado. Sin Firestore no aplica nada. Solo aplica decisiones que pueda comprobar.",
        servicios: ["alianzas", "firestore"], lee: ["temp:decisiones_descuentos"], escribe: ["temp:resultados_descuentos", "aplicacion_descuentos"],
        fallo: "Un 2xx sin ticket, un 502/504 o un timeout quedan «incierto»: no se reintentan solos y se verifican a mano. Tras 10 guardados que no salieron bien se detiene.",
      },
      {
        id: "notificador", nombre: "Notificador", icono: "✉️", corto: "Al terminar todo el período, avisa una sola vez.",
        simple: "Cuando se terminó de aplicar todo el período, avisa UNA sola vez a App Experience (que es quien notifica las órdenes).",
        tecnica: "POST orders-by-period/send con {period, senderEmail}. Apagado por defecto (NOTIFICACION_ENVIAR). Exige aplicación real, última ventana, nada pendiente y un candado por período en Firestore (notificacion-<período>).",
        servicios: ["appexp", "firestore"], lee: ["evaluacion_descuentos", "aplicacion_descuentos"], escribe: ["notificacion_descuentos"],
        fallo: "Avisar dos veces no se deshace; no avisar se arregla a mano. Por eso un 5xx es «incierta» y no se reintenta sola.",
      },
    ],

    /* ----------------------------------------------------------------------- entrada ----- */
    tour: [
      { ir: "inicio", vista: "simple", titulo: "Empieza aquí", texto: "Este agente revisa, estudiante por estudiante, quién tiene derecho a un descuento por convenio. Abajo ves su historia en 5 viñetas y sus 4 garantías de seguridad." },
      { ir: "mapa", titulo: "El mapa: quién habla con quién", texto: "Arriba, los 5 pasos en orden; abajo, los sistemas con los que habla. Haz clic en cualquiera y se iluminan sus conexiones." },
      { ir: "embudo", titulo: "El embudo: por qué no todos reciben el descuento", texto: "Cada estudiante pasa por 9 compuertas y se queda en la primera que no cumple. Pulsa «Ver cómo cae» y mira dónde se queda cada uno." },
      { ir: "recorrido", titulo: "Un estudiante, paso a paso", texto: "Elige un caso y avanza con «Siguiente». Verás qué le pregunta el agente a cada sistema, qué le contestan y qué decide." },
      { ir: "entrada", titulo: "Qué hay que mandarle", texto: "Solo una cosa: el período. Escríbelo en el probador y copia el comando listo." },
      { ir: "servicios", titulo: "Los sistemas que consulta", texto: "Cada llamada tiene un dibujo de lo que envía y lo que recibe, y una tabla de qué hace el agente si sale mal." },
      { ir: "decisiones", titulo: "Los 21 resultados posibles", texto: "Todo estudiante termina en uno. Toca una tarjeta de color para filtrar por grupo." },
      { ir: "salida", titulo: "Qué devuelve", texto: "Un resumen con conteos —nunca cédulas ni correos— y cómo pedir la siguiente tanda." },
      { ir: "operacion", titulo: "Interruptores y ventanas", texto: "Mueve los dos interruptores de seguridad y mira qué haría el agente. Abajo, la calculadora de ventanas con su dibujo." },
      { ir: "faq", titulo: "Preguntas frecuentes", texto: "Las dudas que casi todos tienen la primera vez, con respuesta corta." },
      { ir: "pendiente", titulo: "Lo que aún no está comprobado", texto: "Una documentación honesta dice dónde no está segura. Aquí está lo que falta probar con los sistemas reales." },
    ],

    embudo: {
      titulo: "El embudo: ¿cuántos llegan hasta el descuento?",
      lead: "Cada estudiante pasa por 9 compuertas, en este orden. Se queda en la primera que no cumple, con su resultado anotado.",
      simple: "Imagina una fila de estudiantes que van pasando por puertas. En cada puerta el agente hace UNA pregunta; quien no la cumple se queda ahí y el agente anota por qué. Solo reciben el descuento los que cruzan todas. Haz clic en una puerta para ver qué pregunta y a quién consulta.",
      tecnica: "Es el orden real de las etapas del evaluador: documento → CRM → orden del período → catálogo → vigencia → convenio previo → App360 → formulario. Cada etapa corta al primer fallo; un fallo técnico no cuenta como «no» (queda error_tecnico y se reintenta).",
      ilustrativo: "Los porcentajes de cada compuerta son INVENTADOS para que veas cómo funciona: no son estadísticas de ningún período real. En la práctica el reparto depende de los datos de cada período.",
      nota: "Antes de estas compuertas, cuando se aplica de verdad, el agente mira el candado: si el estudiante ya fue procesado (ya_procesado), lo tiene otra corrida (en_curso) o hay que verificarlo a mano (sin_verificar), se salta sin gastar llamadas.",
      total: 1000, fallo: 1,
      final: { icono: "🎉", nombre: "Reciben el descuento (aplicable)", grupo: "aplicable" },
      compuertas: [
        { id: "documento", icono: "🪪", pregunta: "¿Su cédula tiene un formato válido?", pasa: 99, servicios: [], llamada: false,
          simple: "Lo primero: comprobar que la cédula sean de 5 a 15 números. Si no, ni se molesta en consultar a nadie.",
          tecnica: "5 a 15 dígitos ASCII. Un «CC» o «CEDULA» es un tipo, no una cédula. No consulta ningún sistema.",
          salidas: [{ codigo: "documento_invalido" }] },
        { id: "crm_contacto", icono: "📇", pregunta: "¿Está en el CRM?", pasa: 75, servicios: ["crm"], llamada: true,
          simple: "Busca al estudiante por su cédula en la «libreta de contactos» de la universidad (el CRM).",
          tecnica: "Búsqueda de Contacts por N_mero_de_identificaci_n1. Un 204 o una respuesta vacía es sin_contacto_crm.",
          salidas: [{ codigo: "sin_contacto_crm" }] },
        { id: "crm_convenio", icono: "🏷️", pregunta: "¿Tiene un convenio anotado, y uno solo?", pasa: 85, servicios: ["crm"], llamada: false,
          simple: "Con el contacto encontrado, mira a qué convenio pertenece. Si no tiene ninguno, o tiene dos distintos, no sigue.",
          tecnica: "Lee Convenio1 del contacto (la misma llamada de antes). Sin él: sin_convenio_crm. Más de un nombre distinto tras normalizar tildes y mayúsculas: convenio_ambiguo_crm.",
          salidas: [{ codigo: "sin_convenio_crm", peso: 85 }, { codigo: "convenio_ambiguo_crm", peso: 15 }] },
        { id: "orden", icono: "🧾", pregunta: "¿Tiene la orden de matrícula de este período, sin descuento?", pasa: 90, servicios: ["alianzas"], llamada: true,
          simple: "Pide sus órdenes de pago y busca la del período que se procesa. Debe ser de matrícula y no traer ya un descuento.",
          tecnica: "enrollment-orders con identificationType «C». Se elige la del período con DERECHOS ACADEMICOS o MIXTO (sin educación continuada) y discountValue en 0.",
          salidas: [{ codigo: "sin_orden_periodo", peso: 70 }, { codigo: "orden_sin_derechos", peso: 15 }, { codigo: "orden_con_descuento", peso: 15 }] },
        { id: "catalogo", icono: "📚", pregunta: "¿Su convenio existe en el catálogo?", pasa: 85, servicios: ["alianzas"], llamada: true,
          simple: "Busca el convenio en el catálogo, para ese período y modalidad. El nombre COMPLETO tiene que ser el mismo: compartir una palabra no basta.",
          tecnica: "academic-alliances con term (el nombre del CRM), modeCode, modeGroup y orderPeriod. Nombre completo igual (DESCUENTOS_COINCIDENCIA=exacta); ninguno, varios, o solo uno que contiene al otro, no pasa.",
          salidas: [{ codigo: "sin_convenio_catalogo", peso: 70 }, { codigo: "convenio_no_coincide", peso: 30 }] },
        { id: "vigencia", icono: "📅", pregunta: "¿El convenio está vigente hoy?", pasa: 96, servicios: [], llamada: false,
          simple: "Compara las fechas del convenio con la de hoy. Un convenio que vence hoy sigue vigente hasta las 24:00.",
          tecnica: "Hoy en Colombia (UTC-5) dentro de startDate–endDate. Una fecha ausente es un límite abierto a propósito; fechas presentes pero ilegibles son vigencia_no_verificable.",
          salidas: [{ codigo: "fuera_de_vigencia", peso: 85 }, { codigo: "vigencia_no_verificable", peso: 15 }] },
        { id: "previo", icono: "🕘", pregunta: "¿No tiene ya otro convenio aplicado?", pasa: 92, servicios: ["alianzas"], llamada: true,
          simple: "Si ya tiene otro convenio aplicado, no se le pone uno más (el SENA se renueva y es la excepción).",
          tecnica: "previous-academic-alliance/{cédula}: found con appliedPeriod y convenio que no sea SENA es ya_aplicado. Un 404 de negocio significa «nunca tuvo uno».",
          salidas: [{ codigo: "ya_aplicado" }] },
        { id: "promedio", icono: "🎓", pregunta: "¿Su promedio alcanza el mínimo del convenio?", pasa: 88, servicios: ["app360"], llamada: true,
          simple: "Pregunta al expediente académico si es nuevo o antiguo, en qué programa está y cuál es su promedio. Debe llegar al mínimo que pide el convenio.",
          tecnica: "App360: is-older-student, student-programs y dashboard/cumulative-average. promedio < average del convenio es promedio_insuficiente; sin promedio, o varios programas activos con notas, es promedio_no_verificable.",
          salidas: [{ codigo: "promedio_insuficiente", peso: 75 }, { codigo: "promedio_no_verificable", peso: 25 }] },
        { id: "formulario", icono: "📝", pregunta: "¿Hay datos suficientes para armar el descuento?", pasa: 98, servicios: [], llamada: false,
          simple: "Con lo que juntó de cada sistema arma el formulario. Si falta algo importante (la modalidad, el porcentaje…), no lo arriesga.",
          tecnica: "Sin modalidad, con discount fuera de (0,100], average ilegible, o un antiguo sin promedio o correo institucional: datos_incompletos.",
          salidas: [{ codigo: "datos_incompletos" }] },
      ],
    },

    entrada: {
      lead: "Una sola cosa obligatoria: el período.", leadTecnica: "El payload de entrada y las tres vías para mandarlo.",
      simple: "Al agente solo hay que decirle UNA cosa: de qué período se trata (por ejemplo 26P04). No hay ticket de Zoho ni nada más. Si el período tiene muchos estudiantes, se corre por tandas («ventanas») y cada respuesta dice desde dónde seguir.",
      tecnica: "La entrada es un JSON. Llega por el estado de la sesión, por state_delta del /run o como mensaje del /run (el sobre {data, attributes} del trigger Pub/Sub se desenvuelve solo). El /run exige new_message aunque el período venga en el estado, y la sesión debe existir (en Cloud Run vive en la memoria de UNA instancia).",
      campos: [
        { nombre: "period", tipo: "texto", obligatorio: true, defecto: "—", ejemplo: "26P04", simple: "El código del período académico.", regla: "1 a 5 caracteres alfanuméricos; se normaliza a mayúsculas y sin espacios. Debe ser texto." },
        { nombre: "after_id", tipo: "entero", obligatorio: false, defecto: "—", ejemplo: "4920", simple: "Para seguir con la siguiente tanda: el id que devolvió la corrida anterior.", regla: "Recomendado para continuar: ancla por id, no depende de cuántas filas haya antes. Si vienen offset y after_id, gana after_id." },
        { nombre: "offset", tipo: "entero", obligatorio: false, defecto: "0", ejemplo: "100", simple: "Alternativa a after_id: desde qué número de la lista empezar.", regla: "Posicional: si la lista cambia entre dos tandas, se puede saltar a un estudiante sin avisar. Mejor after_id." },
      ],
      limites: ["El mensaje que se lee como JSON mide hasta 4096 caracteres y es JSON estricto: «run» o «26P04» sueltos no cuentan como período.", "Un /run sin sesión previa responde 404 «Session not found»: crea la sesión y úsala enseguida."],
      vias: [
        { id: "estado", nombre: "Estado de la sesión", simple: "Se pone al crear la sesión." },
        { id: "state_delta", nombre: "state_delta del /run", simple: "Se manda junto a la orden de correr." },
        { id: "mensaje", nombre: "Mensaje del /run", simple: "Se escribe como texto (también sirve en adk web)." },
      ],
      playground: {
        titulo: "Prueba qué entiende el agente",
        ejemplos: [
          { nombre: "Primera ventana", valores: { period: "26P04", after_id: "", offset: "" } },
          { nombre: "Seguir con after_id", valores: { period: "26P04", after_id: "4920", offset: "" } },
          { nombre: "Escrito a la carrera", valores: { period: " 26p04 ", after_id: "", offset: "" } },
          { nombre: "Con offset", valores: { period: "26P04", after_id: "", offset: "100" } },
          { nombre: "Con un error", valores: { period: "periodo2026", after_id: "", offset: "" } },
        ],
        simple: "Escribe un período y mira cómo lo interpreta el agente y qué comando enviar.",
        campos: [
          { id: "period", label: "period", tipo: "texto", valor: "26P04", ayuda: "Prueba con minúsculas o espacios (« 26p04 »): el agente los normaliza." },
          { id: "after_id", label: "after_id (opcional)", tipo: "texto", valor: "", ayuda: "El «siguiente_id» de la corrida anterior." },
          { id: "offset", label: "offset (opcional)", tipo: "texto", valor: "", ayuda: "Posición en la lista; la ignora si pones after_id." },
          { id: "base", label: "URL del servicio", tipo: "texto", valor: "http://localhost:8080", ayuda: "En local: 8080 con adk api_server; en Cloud Run, la URL del servicio." },
          { id: "token", label: "El servicio pide token (privado)", tipo: "check", valor: false, ayuda: "Agrega el ID token de gcloud." },
        ],
        construir: function (v) {
          const errores = [], avisos = [], payload = {};
          const periodoCrudo = String(v.period == null ? "" : v.period);
          const periodo = periodoCrudo.trim().toUpperCase();
          if (!periodo) errores.push({ campo: "period", msg: "Falta el período: sin él el receptor escribe un error y no corre nada." });
          else if (!/^[A-Z0-9]{1,5}$/.test(periodo)) errores.push({ campo: "period", msg: "«" + periodo + "» no parece un período: son de 1 a 5 letras o números (por ejemplo 26P04)." });
          else {
            payload.period = periodoCrudo;
            if (periodoCrudo !== periodo) avisos.push("El agente normaliza «" + periodoCrudo + "» → «" + periodo + "».");
          }
          const entero = function (campo, crudo, max) {
            const t = String(crudo == null ? "" : crudo).trim();
            if (!t) return null;
            if (!/^\d+$/.test(t)) { errores.push({ campo: campo, msg: campo + " debe ser un número entero, sin signo ni decimales." }); return null; }
            if (max && BigInt(t) > max) { errores.push({ campo: campo, msg: campo + " es demasiado grande (el máximo es 2^63-1)." }); return null; }
            return Number(t);
          };
          const afterId = entero("after_id", v.after_id, 9223372036854775807n);
          const offset = entero("offset", v.offset);
          if (afterId !== null) payload.after_id = afterId;
          if (offset !== null) payload.offset = offset;
          if (afterId !== null && offset !== null) avisos.push("Vienen los dos: gana after_id y el offset se ignora.");
          if (offset !== null && afterId === null) avisos.push("El offset es posicional: si la lista cambia entre tandas puede saltarse a alguien. Mejor continúa con after_id.");

          let entiende = "";
          if (!errores.length) {
            entiende = "Procesará el período " + periodo + (afterId !== null
              ? ", empezando por el primer estudiante con id mayor que " + afterId + "."
              : offset !== null && offset > 0 ? ", empezando por la posición " + offset + " de la lista."
              : ", desde el primer estudiante de la lista.");
          }

          const base = String(v.base || "http://localhost:8080").trim().replace(/\/+$/, "");
          const via = v.via || "estado";
          const urlSesion = base + "/apps/descuentos_anticipados/users/u1/sessions";
          const urlRun = base + "/run";
          const cuerpoSesion = { session_id: "s1", state: via === "estado" ? payload : {} };
          const cuerpoRun = { app_name: "descuentos_anticipados", user_id: "u1", session_id: "s1",
            new_message: { role: "user", parts: [{ text: via === "mensaje" ? JSON.stringify(payload) : "ejecutar" }] } };
          if (via === "state_delta") cuerpoRun.state_delta = payload;
          const j = function (o) { return JSON.stringify(o); };
          const q = function (s) { return String(s).replace(/'/g, "'\\''"); };
          const pq = function (s) { return String(s).replace(/'/g, "''"); };
          const bash = [
            v.token ? "TOKEN=$(gcloud auth print-identity-token)" : null,
            "curl -X POST '" + urlSesion + "' -H 'content-type: application/json'" + (v.token ? " -H \"Authorization: Bearer $TOKEN\"" : "") + " -d '" + q(j(cuerpoSesion)) + "'",
            "curl -X POST '" + urlRun + "' -H 'content-type: application/json'" + (v.token ? " -H \"Authorization: Bearer $TOKEN\"" : "") + " -d '" + q(j(cuerpoRun)) + "'",
          ].filter(Boolean).join("\n\n");
          const hdr = v.token ? " -Headers @{ Authorization = \"Bearer $token\" }" : "";
          const ps = [
            v.token ? "$token = gcloud auth print-identity-token" : null,
            "Invoke-RestMethod -Method Post -Uri '" + urlSesion + "' -ContentType 'application/json'" + hdr + " -Body '" + pq(j(cuerpoSesion)) + "'",
            "Invoke-RestMethod -Method Post -Uri '" + urlRun + "' -ContentType 'application/json'" + hdr + " -TimeoutSec 600 -Body '" + pq(j(cuerpoRun)) + "'",
          ].filter(Boolean).join("\n\n");
          return {
            ok: !errores.length, errores: errores, avisos: avisos, entiende: entiende,
            json: payload, jsonTitulo: via === "estado" ? "Va en el «state» al crear la sesión" : via === "state_delta" ? "Va en el «state_delta» del /run" : "Va como texto dentro del mensaje del /run",
            comandos: [{ id: "bash", nombre: "curl (bash)", codigo: bash }, { id: "ps", nombre: "PowerShell", codigo: ps }],
            nota: "Son dos llamadas: crear la sesión y, enseguida, correr. En Cloud Run la sesión vive en la memoria de una sola instancia, así que no las separes en el tiempo.",
          };
        },
      },
    },

    /* --------------------------------------------------------------------- servicios ----- */
    servicios: [
      /* ============================ App Experience ============================ */
      {
        id: "appexp", nombre: "App Experience", icono: "📱", color: "#4c6ef5", tipo: "API REST v2",
        simple: "El sistema de CUN que sabe qué estudiantes tienen orden de pago en un período y que se encarga de notificar las órdenes. El agente le pide la lista al empezar y le avisa al terminar.",
        base: "APPEXPERIENCE_API_URL (CON /api/v2)", auth: "Bearer: login con el usuario técnico del agente (APPEXPERIENCE_API_USERNAME / _PASSWORD); un 401 renueva el token UNA vez",
        usadoPor: ["buscador", "notificador"],
        endpoints: [
          {
            id: "login", metodo: "POST", ruta: "/auth/login", para: "Inicia sesión y obtiene el token",
            simple: "Antes de pedir nada, el agente se identifica con su propio usuario técnico y recibe una «llave temporal» (token) que dura cerca de una hora.",
            envia: { ejemplo: { username: "<usuario-tecnico>", password: "<password>" }, simple: ["Su usuario técnico y su clave (salen de las variables del servicio, nunca de un mensaje)."],
              campos: [{ campo: "username", para: "APPEXPERIENCE_API_USERNAME" }, { campo: "password", para: "APPEXPERIENCE_API_PASSWORD" }] },
            espera: { ejemplo: { access_token: "eyJhbGciOi…", expires_in: 3600 }, simple: ["Un token. Acepta access_token, token o accessToken, en la raíz o dentro de «data»."],
              campos: [{ campo: "access_token", para: "Se manda como «Authorization: Bearer …» en las demás llamadas (también lo lee de token o accessToken)." }, { campo: "expires_in", para: "Cuánto dura; si no viene se asume ~59 min." }] },
            fallos: [
              { caso: "Clave rechazada (4xx) o respuesta sin token", hace: "No reintenta: el servicio queda sin poder leer/avisar.", tono: "err" },
              { caso: "Red, 429 o 5xx", hace: "Se reintenta (3 intentos, esperando 0,5 y 1 s).", tono: "warn" },
              { caso: "Un solo login a la vez", hace: "Aunque haya varias peticiones en vuelo, comparten el mismo token.", tono: "ok" },
            ],
          },
          {
            id: "estudiantes", metodo: "GET", ruta: "/notification/orders-by-period/agreement-students", para: "Lista los estudiantes del período",
            simple: "El agente pregunta: «¿qué estudiantes tienen orden de pago en el período 26P04?». La respuesta llega por páginas y el agente verifica que no falte ninguna.",
            envia: { ejemplo: { period: "26P04", page: 1, limit: 100 }, formato: "query",
              simple: ["El período, el número de página y cuántos por página (100 por defecto)."],
              campos: [{ campo: "period", para: "Período normalizado." }, { campo: "page", para: "Empieza en 1; las demás páginas se piden de a 6 en paralelo." }, { campo: "limit", para: "ESTUDIANTES_POR_PAGINA: 100 por defecto, de 1 a 500." }] },
            espera: {
              ilustrativo: true,
              ejemplo: { data: [{ id: 4821, identificationNumber: CED, institutionalEmail: "estudiante.ejemplo@example.com", personalEmail: "estudiante.ejemplo@correo.example", mobilePhone: "3001234567", period: "26P04" }], total: 778, totalPages: 8 },
              simple: ["Una lista de estudiantes (con su cédula, correos y celular) y, si la API lo dice, cuántos hay en total."],
              campos: [
                { campo: "identificationNumber", para: "La cédula. Se reconoce por variantes (identificationNumber, documentNumber, num_identificacion…). Debe tener 5 a 15 dígitos ASCII." },
                { campo: "id", para: "Entero único y ascendente por estudiante: es el ancla de after_id. Si la API no trae uno, el agente lo asigna por posición." },
                { campo: "total", para: "Si lo anuncia, el agente comprueba que llegaron todas las filas." },
                { campo: "totalPages", para: "Si lo anuncia, pide las demás páginas en paralelo." },
              ],
              normalizada: { titulo: "Cómo entrega cada fila al resto del pipeline", ejemplo: fila },
              nota: "La respuesta de esta API no es pública: los nombres de campo se reconocen por variantes. Para ver la forma real sin imprimir datos: python scripts/explorar_api_estudiantes.py.",
            },
            fallos: [
              { caso: "Una página falla, llegan menos filas que el total, una página repetida, > 20.000 filas o > 60 s", hace: "«error» con el motivo (solo nombres de campo, nunca valores). Nunca una lista recortada.", tono: "err" },
              { caso: "429, 502, 503, 504 o fallo de red", hace: "Se reintenta (3 intentos); si una página falla del todo, se cancelan las demás.", tono: "warn" },
              { caso: "Un 200 con error en el cuerpo, o una página vacía en medio", hace: "No se toma por «período vacío»: se pide de nuevo y, si sigue raro, la lectura falla.", tono: "err" },
              { caso: "Período sin estudiantes", hace: "Lista vacía válida; pero el aviso de fin de período exige total > 0.", tono: "ok" },
            ],
          },
          {
            id: "aviso", metodo: "POST", ruta: "/notification/orders-by-period/send", para: "Avisa que el período terminó",
            simple: "Cuando ya se aplicaron los descuentos de TODO el período, el agente le dice a App Experience: «ya terminé este período, notifica las órdenes». Sale una sola vez por período.",
            envia: { ejemplo: { period: "26P04", senderEmail: "<NOTIFICACION_SENDER_EMAIL>" }, simple: ["El período y el correo de quien envía el aviso (no tiene valor por defecto a propósito)."],
              campos: [{ campo: "period", para: "El período que terminó." }, { campo: "senderEmail", para: "NOTIFICACION_SENDER_EMAIL: un correo válido." }] },
            espera: { ejemplo: "HTTP 200 (cualquier 2xx)", simple: ["Cualquier respuesta 2xx. No se mira el cuerpo."],
              campos: [{ campo: "2xx", para: "= «enviada». Primer envío real el 2026-11-25: HTTP 200 en 2,6 s con el período 2027B." }],
              nota: "Si la API devolviera un 200 con un error en el cuerpo, hoy se tomaría por enviada: está pendiente decidir si exigir una forma de éxito." },
            fallos: [
              { caso: "5xx, lectura cortada, plazo de 75 s o error inesperado", hace: "«incierta»: pudo haberse enviado. NO se reintenta sola; se verifica a mano. Candado en done.", tono: "err" },
              { caso: "4xx de negocio (400, 422…)", hace: "«rechazada»: no salió nada. Se reintenta repitiendo la última ventana.", tono: "warn" },
              { caso: "Login fallido, 401/403/404/405/408/429, redirección o no conectó", hace: "«error_tecnico»: no salió nada; se reintenta.", tono: "warn" },
              { caso: "El período ya se avisó (candado done, sending o en curso)", hace: "«ya_notificada»: no se repite. Pub/Sub entrega al menos una vez y un mensaje repetido no repite el aviso.", tono: "ok" },
            ],
          },
        ],
      },

      /* ================================ Zoho CRM ================================ */
      {
        id: "crm", nombre: "Zoho CRM", icono: "📇", color: "#e8590c", tipo: "API REST (solo lectura)",
        simple: "La «libreta de contactos» de CUN. Ahí está anotado a qué convenio pertenece cada estudiante. Es la fuente que decide qué descuento le podría tocar.",
        base: "ZOHO_CRM_API_BASE_URL (termina en /crm/<versión>)", auth: "OAuth con refresh token (ZOHO_CRM_API_*) o, si no está, el webhook de token (ZOHO_TOKEN_WEBHOOK_*). Header «Authorization: Zoho-oauthtoken …»",
        usadoPor: ["evaluador"],
        endpoints: [
          {
            id: "token", metodo: "POST", ruta: "ZOHO_CRM_API_TOKEN_URL", para: "Pide el token de acceso (OAuth)",
            simple: "Cambia una credencial de larga duración (refresh token) por una llave temporal de una hora.",
            envia: { ejemplo: { refresh_token: "<refresh-token>", client_id: "<client-id>", client_secret: "<client-secret>", grant_type: "refresh_token" }, formato: "form",
              simple: ["Las credenciales OAuth, en el cuerpo del formulario (nunca en la URL)."],
              campos: [{ campo: "grant_type", para: "ZOHO_CRM_API_GRANT_TYPE; por defecto refresh_token." }] },
            espera: { ejemplo: { access_token: "1000.abcd…", expires_in: 3600 }, simple: ["Un access_token (se guarda ~50 minutos)."],
              campos: [{ campo: "access_token", para: "Se usa en cada búsqueda. Sin él, ZohoCRMError → error_tecnico de la etapa crm." }] },
            fallos: [{ caso: "No hay access_token o falla la red", hace: "ZohoCRMError: el estudiante queda en error_tecnico (etapa crm), NO «sin convenio».", tono: "err" }],
          },
          {
            id: "buscar", metodo: "GET", ruta: "/Contacts/search", para: "Busca el contacto por cédula y lee su convenio",
            simple: "El agente pregunta al CRM: «¿qué contacto tiene esta cédula y a qué convenio pertenece?».",
            envia: { ejemplo: { criteria: "(N_mero_de_identificaci_n1:equals:" + CED + ")" }, formato: "query",
              simple: ["La cédula, que debe ser solo dígitos (nada que pueda alterar la búsqueda)."],
              campos: [{ campo: "criteria", para: "Campo del CRM N_mero_de_identificaci_n1 igual a la cédula. Solo dígitos ASCII (5 a 15): cualquier otra cosa no se consulta." }] },
            espera: { ejemplo: { data: [{ id: "5059000000123456", Full_Name: "ESTUDIANTE EJEMPLO", Estado: "Activo", Convenio1: { name: CONVENIO, id: "5059000000654321" } }] },
              simple: ["El contacto y, dentro, el nombre del convenio (Convenio1). Un 204 significa «no hay contacto»."],
              campos: [{ campo: "data[].Convenio1.name", para: "El convenio registrado. Si hay varios contactos con convenios DISTINTOS → convenio_ambiguo_crm (revisión manual)." }, { campo: "data[]", para: "Vacío o 204 → sin_contacto_crm; contacto sin Convenio1 → sin_convenio_crm." }] },
            fallos: [
              { caso: "204 o cuerpo vacío con 2xx", hace: "Es «sin resultados» (negocio): sin_contacto_crm.", tono: "ok" },
              { caso: "401", hace: "Renueva el token UNA vez y reintenta.", tono: "warn" },
              { caso: "429, 5xx, red o cuerpo no interpretable", hace: "ZohoCRMError → error_tecnico (etapa crm). Se reintenta en otra corrida; cuenta para el freno.", tono: "err" },
            ],
          },
        ],
      },

      /* ============================ API de alianzas ============================ */
      {
        id: "alianzas", nombre: "API de alianzas", icono: "🤝", color: "#0c8599", tipo: "API REST v1",
        simple: "El sistema de convenios de CUN. Sabe las órdenes de matrícula de cada estudiante, el catálogo de convenios (con su % de descuento, vigencia y promedio mínimo) y es donde se CREA el descuento.",
        base: "API_BASE_URL (SIN /api/v1: cada llamada lo agrega)", auth: "Bearer: login propio (API_USERNAME / API_PASSWORD) en POST /api/v1/auth/login; un 401 renueva el token una vez",
        usadoPor: ["evaluador", "aplicador"],
        endpoints: [
          {
            id: "ordenes", metodo: "POST", ruta: "/api/v1/student/enrollment-orders", para: "Órdenes de matrícula del estudiante",
            simple: "El agente pide los «recibos» de matrícula del estudiante y se queda con el del período que está procesando.",
            envia: { ejemplo: { identificationType: "C", identificationNumber: CED }, simple: ["El tipo de documento (siempre «C») y la cédula."],
              campos: [{ campo: "identificationType", para: "Siempre «C»." }, { campo: "identificationNumber", para: "La cédula." }] },
            espera: { ilustrativo: true, ejemplo: { data: [orden] }, simple: ["Una lista de órdenes (también acepta la lista sola). Se elige la del período: de derechos académicos o mixta, sin descuento previo."],
              campos: [
                { campo: "period", para: "Debe ser el período que se procesa (no la más reciente de cualquiera)." },
                { campo: "description", para: "Debe contener «DERECHOS ACADEMICOS» o «MIXTO» (un descuento de matrícula no va a un carné)." },
                { campo: "mode", para: "Si es «EDUCACION CONTINUADA» la orden se descarta." },
                { campo: "discountValue", para: "> 0 (o negativo, o ilegible) → orden_con_descuento (revisión manual)." },
                { campo: "modeGroup", para: "Modalidad (Virtual, Distancia, Presencial, Articulacion); si falta se deduce de la letra del período." },
                { campo: "modeCode", para: "Código de modalidad para buscar en el catálogo (numérico)." },
                { campo: "order", para: "Número de orden; entre varias, gana la más reciente por fecha y número." },
                { campo: "unitCode", para: "Va al formulario como «headquarters»." },
                { campo: "academicProgram", para: "Va al formulario como «program»." },
                { campo: "document", para: "Va al formulario como «orderDocument». No se sabe si es la cédula o un tipo de documento (pendiente)." },
                { campo: "fullName", para: "Va al formulario." },
                { campo: "emailAddress", para: "Correo institucional del formulario." },
                { campo: "personalEmailAddress", para: "Correo personal del formulario." },
                { campo: "mobilePhone", para: "Celular del formulario." },
              ],
              nota: "Forma ilustrativa armada con los campos que el código lee (reglas_convenio.py); la respuesta real puede traer más." },
            fallos: [
              { caso: "404", hace: "Respuesta de negocio: sin órdenes → sin_orden_periodo.", tono: "ok" },
              { caso: "Cualquier otro error", hace: "error_tecnico (etapa ordenes).", tono: "err" },
            ],
          },
          {
            id: "catalogo", metodo: "POST", ruta: "/api/v1/student/academic-alliances", para: "Catálogo de convenios vigentes",
            simple: "El agente busca en el catálogo el convenio que el CRM dijo, y de ahí saca cuánto descuento da, hasta cuándo vale y qué promedio exige.",
            envia: { ejemplo: { term: CONVENIO, modeCode: 3, modeGroup: "Virtual", orderPeriod: "26P04" }, simple: ["El nombre del convenio (tal como lo dio el CRM), la modalidad y el período."],
              campos: [{ campo: "term", para: "Nombre del CRM sin tildes y en mayúsculas (conserva la puntuación: «S.A.S»)." }, { campo: "modeCode", para: "De la orden." }, { campo: "modeGroup", para: "Valor exacto: Virtual, Distancia, Presencial o Articulacion (si no, la API responde 400)." }, { campo: "orderPeriod", para: "El período. Los campos vacíos se omiten." }] },
            espera: { ilustrativo: true, ejemplo: { data: [catalogo] }, simple: ["Una lista de convenios. El agente solo acepta uno cuyo NOMBRE COMPLETO sea igual al del CRM."],
              campos: [
                { campo: "partnerLegalName", para: "Se compara con el nombre del CRM (igual, sin tildes ni mayúsculas; con DESCUENTOS_COINCIDENCIA=contenida basta que uno contenga al otro con 2+ palabras)." },
                { campo: "discount", para: "% de descuento: número mayor que 0 y hasta 100 (un 0 va a revisión)." },
                { campo: "average", para: "Promedio mínimo. Ausente = no se exige; presente pero ilegible = revisión." },
                { campo: "startDate", para: "Inicio de vigencia. Ausente = límite abierto." },
                { campo: "endDate", para: "Fin de vigencia. Se compara con la fecha de hoy de Colombia." },
                { campo: "concept", para: "Va al formulario (allianceNoteConcept)." },
                { campo: "cause", para: "Va al formulario (allianceNoteReason)." },
                { campo: "agreementId", para: "Identifica al convenio: filas repetidas solo cuentan como una si son IDÉNTICAS (si no, es ambiguo y no se aplica)." },
              ] },
            fallos: [
              { caso: "404 o lista vacía", hace: "sin_convenio_catalogo (negocio).", tono: "ok" },
              { caso: "Varios coinciden, o ninguno coincide con el nombre completo", hace: "convenio_no_coincide → revisión manual. No se adivina.", tono: "warn" },
              { caso: "Cualquier otro error", hace: "error_tecnico (etapa catalogo).", tono: "err" },
            ],
          },
          {
            id: "previo", metodo: "GET", ruta: "/api/v1/student/previous-academic-alliance/{cédula}", para: "Convenio previo del estudiante",
            simple: "Pregunta si el estudiante ya tiene otro convenio aplicado. Si ya tiene uno, no se le pone otro (salvo el SENA, que se renueva).",
            envia: { ejemplo: "GET …/previous-academic-alliance/" + CED, formato: "texto", simple: ["La cédula, en la ruta."], campos: [{ campo: "{cédula}", para: "En la ruta de la URL: por eso los logs NO muestran el texto de este error (llevaría la cédula)." }] },
            espera: { ejemplo: { found: true, appliedPeriod: "2025-2" }, simple: ["Si ya tuvo un convenio y en qué período."],
              campos: [{ campo: "found", para: "Lo agrega el agente: true si la API devolvió un convenio, false ante un 404 de negocio." }, { campo: "appliedPeriod", para: "Si hay uno aplicado → ya_aplicado (salvo SENA). Llega como «2025-2», no como «26P04»: hoy cualquiera frena." }] },
            fallos: [
              { caso: "404 con cuerpo vacío o JSON de negocio", hace: "«Nunca tuvo uno»: sigue.", tono: "ok" },
              { caso: "404 con HTML de un proxy o «Cannot GET …»", hace: "error_tecnico (etapa previo): dejarlo pasar aplicaría a quien ya tiene un convenio.", tono: "err" },
              { caso: "404 SIN cuerpo de una ruta rota", hace: "Indistinguible del de negocio (límite conocido). Vigila que ya_aplicado no sea 0 sospechosamente.", tono: "warn" },
            ],
          },
          {
            id: "guardar", metodo: "POST", ruta: "/api/v1/student-adk/save-academic-alliance", para: "Crea y aprueba el descuento (NO se deshace)",
            simple: "El paso decisivo: le dice al sistema financiero «aplícale este convenio a este estudiante». Una vez creado no se puede deshacer, por eso solo se envía con todas las garantías.",
            envia: { ejemplo: formulario, formato: "form", simple: ["Un formulario con 19 datos: quién es el estudiante, qué orden, qué convenio, qué descuento y su promedio."],
              campos: [
                { campo: "identificationNumber", para: "La cédula." },
                { campo: "fullName", para: "De la orden." },
                { campo: "allianceName", para: "partnerLegalName del catálogo." },
                { campo: "allianceDiscount", para: "discount del catálogo (número)." },
                { campo: "allianceAverage", para: "average del catálogo (número)." },
                { campo: "allianceValidity", para: "endDate del catálogo." },
                { campo: "allianceNoteConcept", para: "concept del catálogo." },
                { campo: "allianceNoteReason", para: "cause del catálogo." },
                { campo: "studentAverage", para: "Promedio de App360 (vacío si no se necesitó)." },
                { campo: "isOlderStudent", para: "«1» o «0», de App360." },
                { campo: "orderNumber", para: "order de la orden." },
                { campo: "orderPeriod", para: "period de la orden." },
                { campo: "orderDocument", para: "document de la orden." },
                { campo: "modality", para: "modeGroup de la orden o, si falta, la letra del período." },
                { campo: "program", para: "academicProgram de la orden." },
                { campo: "headquarters", para: "unitCode de la orden." },
                { campo: "institutionalEmail", para: "Correo de la orden o de la fila. Un estudiante ANTIGUO lo exige." },
                { campo: "personalEmail", para: "Correo personal de la orden o de la fila." },
                { campo: "mobilePhoneNumber", para: "Celular de la orden o de la fila." },
              ],
              nota: "Se envía como formulario (sin archivos: no hay PDFs en este flujo). Los valores vacíos se omiten. Lleva datos personales: no se registra en logs ni sale por la API." },
            espera: { ilustrativo: true, ejemplo: { ticketId: "TK-2026-004321" }, simple: ["Un número de ticket que demuestra que el descuento se creó."],
              campos: [{ campo: "ticketId", para: "Única prueba de que se creó (también vale savedRequestId). Sin ninguno de los dos NO se da por aplicado." }, { campo: "savedRequestId", para: "Alternativa a ticketId." }],
              nota: "Qué responde exactamente cuando funciona está pendiente de confirmar en el primer ensayo con QA." },
            fallos: [
              { caso: "2xx con ticketId o savedRequestId", hace: "aplicado.", tono: "ok" },
              { caso: "2xx con ticketId Y un error en el cuerpo (p. ej. falló el correo)", hace: "incierto con ticket: el descuento SÍ se creó, no se reintenta.", tono: "warn" },
              { caso: "2xx SIN ticket (HTML de un WAF, cuerpo vacío, {})", hace: "incierto: no prueba que se creó nada; a verificar a mano; suma al freno.", tono: "err" },
              { caso: "4xx con «message» (menos 401/403/404/405/408/429)", hace: "rechazado: la API lo rechazó por una regla de negocio. Final.", tono: "warn" },
              { caso: "401/403/404/405/408/429, 4xx sin message, 3xx o 5xx (salvo 502/504)", hace: "Fallo técnico: no se aplicó; se reintenta en otra corrida.", tono: "warn" },
              { caso: "502/504, lectura cortada o error inesperado", hace: "incierto: pudo haberse procesado. No se reintenta sola.", tono: "err" },
              { caso: "No conectó o falló el login", hace: "No salió nada: reintentable.", tono: "ok" },
            ],
          },
        ],
      },

      /* ================================= App360 ================================= */
      {
        id: "app360", nombre: "App360", icono: "📊", color: "#b7791f", tipo: "API REST v1",
        simple: "El expediente académico del estudiante. Le dice al agente si el estudiante es nuevo o antiguo y cuál es su promedio acumulado.",
        base: "API_360_URL (CON /api/v1)", auth: "Bearer: login propio (API_360_USERNAME / API_360_PASSWORD) en POST {API_360_URL}/auth/login",
        usadoPor: ["evaluador"],
        endpoints: [
          {
            id: "antiguo", metodo: "POST", ruta: "/student/is-older-student", para: "¿Es estudiante antiguo?",
            simple: "Pregunta si el estudiante es antiguo. Importa porque a los antiguos el guardado les exige promedio y correo institucional.",
            envia: { ejemplo: { identificationType: "CC", identificationNumber: CED }, simple: ["Tipo de documento «CC» y la cédula."], campos: [{ campo: "identificationType", para: "Siempre «CC» (ojo: en la API de alianzas es «C»)." }] },
            espera: { ejemplo: { isOlderStudent: false }, simple: ["Sí o no."], campos: [{ campo: "isOlderStudent", para: "Se normaliza a «1»/«0»; cualquier otra cosa se toma como «no se pudo determinar»." }] },
            fallos: [{ caso: "Sin respuesta clara, error o red", hace: "error_tecnico (etapa app360): no se asume que es nuevo.", tono: "err" }],
          },
          {
            id: "programas", metodo: "POST", ruta: "/student/student-programs", para: "Programas del estudiante",
            simple: "Lista los programas en los que está (o estuvo) para saber de cuál tomar el promedio.",
            envia: { ejemplo: { identificationType: "CC", identificationNumber: CED }, simple: ["Tipo de documento y cédula."], campos: [] },
            espera: { ejemplo: [{ studentProgramId: 9001, status: "ACTIVO", curriculumName: "ADMINISTRACION DE EMPRESAS", unitName: "SEDE B01" }], simple: ["Sus programas, con su estado."],
              campos: [{ campo: "studentProgramId", para: "Sin él, el programa no cuenta." }, { campo: "status", para: "Solo se miran primero los «ACTIVO»." }, { campo: "curriculumName", para: "«EDUCACION CONTINUADA» no cuenta como programa activo." }] },
            fallos: [{ caso: "Sin programas válidos", hace: "Motivo «sin_notas»: promedio no verificable.", tono: "warn" }, { caso: "Error o red", hace: "error_tecnico (etapa app360).", tono: "err" }],
          },
          {
            id: "promedio", metodo: "POST", ruta: "/student/dashboard/cumulative-average", para: "Promedio acumulado de un programa",
            simple: "Pide el promedio del programa activo. Si hubiera más de un programa activo con notas, el agente NO adivina cuál usar y manda el caso a revisión.",
            envia: { ejemplo: { studentProgramId: 9001, identificationNumber: CED }, simple: ["El programa y la cédula."], campos: [] },
            espera: { ejemplo: [{ academicPeriod: "2026-2", cumulativeAverage: 4.2 }], simple: ["Los promedios por período académico."],
              campos: [{ campo: "cumulativeAverage", para: "Se toma el del academicPeriod más reciente." }, { campo: "academicPeriod", para: "Para elegir el más reciente." }] },
            fallos: [
              { caso: "Varios programas activos con notas", hace: "promedio_no_verificable (revisión manual): no se sabe cuál usar.", tono: "warn" },
              { caso: "Sin notas en los activos", hace: "Busca en programas anteriores (la historia de un antiguo puede vivir en uno graduado).", tono: "ok" },
              { caso: "Error o red", hace: "error_tecnico (etapa app360).", tono: "err" },
            ],
          },
        ],
      },

      /* ================================ Firestore ================================ */
      {
        id: "firestore", nombre: "Firestore", icono: "🗒️", color: "#7048e8", tipo: "Base de datos (candados)",
        simple: "Un «cuaderno de ya hecho». Antes de aplicar un descuento el agente anota que va a hacerlo, y al terminar anota qué pasó. Así, aunque se repita la corrida o llegue un mensaje duplicado, nadie recibe el mismo descuento dos veces.",
        base: "GOOGLE_CLOUD_PROJECT + FIRESTORE_DATABASE (categorizador-dev) · colección IDEMPOTENCY_COLLECTION (descuentos_anticipados_idempotency)", auth: "Cuenta de servicio de Cloud Run (roles/datastore.user)",
        usadoPor: ["evaluador", "aplicador", "notificador"],
        endpoints: [
          {
            id: "leer", metodo: "Firestore", ruta: "leer_estado(período, cédula)", para: "Lectura previa del candado",
            simple: "Antes de evaluar a un estudiante, mira si alguien ya lo procesó o lo está procesando, para no gastar llamadas.",
            envia: { ejemplo: { coleccion: "descuentos_anticipados_idempotency", documento: "<HMAC(26P04 + cédula)>" }, formato: "texto", simple: ["La clave del estudiante en el período (un código que no deja ver la cédula)."],
              campos: [{ campo: "documento", para: "Hash de período + cédula. Con IDEMPOTENCY_HMAC_KEY es un HMAC irreversible; sin ella, un SHA-256 simple (seudónimo)." }] },
            espera: { ejemplo: { status: "done", resultado: "aplicado", ticketId: "TK-2026-004321", periodo: "26P04", sinuId: 4821 },
              simple: ["Si existe, en qué estado quedó."],
              campos: [{ campo: "status", para: "processing · sending · done · error" }, { campo: "resultado", para: "aplicado · rechazado · incierto" }, { campo: "sendingAt", para: "Para saber si un «sending» tiene más de un TTL (15 min)." }] },
            fallos: [
              { caso: "done con aplicado o rechazado", hace: "ya_procesado: se salta sin gastar llamadas.", tono: "ok" },
              { caso: "sending de más de un TTL, o done con incierto", hace: "sin_verificar: alguien lo verifica a mano. FRENA el aviso del período.", tono: "err" },
              { caso: "processing fresco, o sending de menos de un TTL", hace: "en_curso: otra corrida lo tiene. FRENA el aviso. No se toca a mano.", tono: "warn" },
              { caso: "La lectura falla", hace: "error_tecnico (etapa idempotencia): no se evalúa, tampoco se podría reclamar.", tono: "err" },
            ],
          },
          {
            id: "reclamar", metodo: "Firestore", ruta: "claim → mark_sending", para: "Reserva el candado antes de enviar",
            simple: "Reserva al estudiante («lo estoy procesando») y deja constancia de que va a enviar. Si no puede reservarlo, no envía nada.",
            envia: { ejemplo: { status: "processing → sending", sendingAt: 1764500000.0, updatedAt: "SERVER_TIMESTAMP" }, simple: ["Dos escrituras: reservar y confirmar el envío."], campos: [{ campo: "claim", para: "Transacción: si otra corrida ya lo reservó → omitido_duplicado." }, { campo: "sending", para: "No caduca: si la instancia muere con el POST en vuelo, nadie lo reenvía solo." }] },
            espera: { ejemplo: "Candado reservado", simple: ["Confirmación."], campos: [] },
            fallos: [{ caso: "Firestore no responde (plazo 15 s)", hace: "sin_idempotencia: NO se aplica nada de esa corrida.", tono: "err" }, { caso: "El cliente corta la conexión a mitad", hace: "El tramo de envío termina en su propia tarea y cierra el candado con lo que de verdad pasó.", tono: "ok" }],
          },
          {
            id: "cerrar", metodo: "Firestore", ruta: "mark_done", para: "Cierra el candado con el resultado real",
            simple: "Anota qué pasó de verdad: aplicado, rechazado o incierto, y el ticket si lo hubo. Es la lista de a quién se le aplicó qué.",
            envia: { ejemplo: { status: "done", resultado: "aplicado", ticketId: "TK-2026-004321", httpStatus: 200, periodo: "26P04", sinuId: 4821 }, simple: ["Resultado, ticket y estado HTTP."], campos: [{ campo: "sinuId", para: "El id de la fila del estudiante (nunca la cédula)." }] },
            espera: { ejemplo: "Candado cerrado", simple: ["Confirmación."], campos: [] },
            fallos: [{ caso: "El cierre falla", hace: "Log DESCUENTOS_LOCK_SIN_CERRAR con período, id de fila y ticket: es el único rastro.", tono: "err" }],
          },
          {
            id: "aviso", metodo: "Firestore", ruta: "notificacion-<período>", para: "Candado del aviso de fin de período",
            simple: "Otro candado, uno por período, para que el aviso a App Experience salga una sola vez.",
            envia: { ejemplo: { documento: "notificacion-26P04", flujo: "claim → sending → POST → done" }, formato: "texto", simple: ["El mismo flujo que los guardados."], campos: [] },
            espera: { ejemplo: { status: "done", estado: "enviada" }, simple: ["Si ya se avisó."], campos: [] },
            fallos: [{ caso: "No se puede reclamar", hace: "No se envía el aviso.", tono: "err" }, { caso: "Hay que repetir un aviso", hace: "Un humano borra el documento notificacion-<período> de la colección.", tono: "warn" }],
          },
        ],
      },
    ],

    /* -------------------------------------------------------------------- recorrido ----- */
    recorrido: {
      titulo: "Sigue a un estudiante, paso a paso",
      simple: "Elige un caso y avanza con «Siguiente». Verás exactamente qué le pregunta el agente a cada sistema, qué le contestan y por qué decide lo que decide. Los datos son inventados.",
      etapas: [
        { id: "entrada", nombre: "Estudiante" }, { id: "candado", nombre: "Candado", soloReal: true }, { id: "crm", nombre: "CRM" },
        { id: "orden", nombre: "Orden" }, { id: "catalogo", nombre: "Catálogo" }, { id: "vigencia", nombre: "Vigencia" },
        { id: "previo", nombre: "Previo" }, { id: "app360", nombre: "App360" }, { id: "guardar", nombre: "Guardar" },
      ],
      modo: { etiqueta: "Aplicar de verdad (DESCUENTOS_APLICAR)", simple: "Apagado = «en seco»: el agente evalúa y cuenta, pero no crea nada." },
      escenarios: [
        {
          id: "aplica", nombre: "Le toca el descuento", grupo: "aplicable",
          resumen: "Cumple todo: se crea el descuento.",
          pasos: [P.fila, P.candado, P.crm, P.orden, P.catalogo, P.vigencia, P.previo, P.antiguo, P.programas, P.promedio(4.2, true), P.formulario,
            P.reclamar,
            P.guardar({ ticketId: "TK-2026-004321" }, 200, { tipo: "sigue", texto: "200 con ticketId: el descuento se creó." }),
            P.cerrar("aplicado", "TK-2026-004321", "Aplicado: 15 % de descuento. Cuenta como terminado.", { final: final("aplicado", "aplicable", "Descuento aplicado", "El candado queda en «done»: este estudiante no se vuelve a procesar. Cuenta para el aviso de fin de período.") })],
          secoFin: { etapa: "guardar", tipo: "local", titulo: "En seco: se cuenta, no se guarda", explica: "Con DESCUENTOS_APLICAR apagado (el valor por defecto) el aplicador solo cuenta a quién se lo aplicaría. No toca Firestore ni la API de alianzas.",
            decision: { tipo: "fin", codigo: "aplicable", grupo: "aplicable", texto: "Cuenta como «candidato»: se le aplicaría.", consecuencia: "No se creó nada. El resumen dice modo «seco» y cuántos candidatos hay. El aviso de fin de período NO sale en seco." } },
        },
        {
          id: "promedio", nombre: "Promedio insuficiente", grupo: "no_aplica",
          resumen: "Su promedio no alcanza el mínimo del convenio.",
          pasos: [P.fila, P.candado, P.crm, P.orden, P.catalogo, P.vigencia, P.previo, P.antiguo, P.programas, P.promedio(3.1, false)],
          cierre: final("promedio_insuficiente", "no_aplica", "No se aplica: promedio insuficiente", "No se guarda nada. Cuenta como TERMINADO (no frena el aviso del período): es el resultado de la decisión."),
        },
        {
          id: "previo", nombre: "Ya tenía otro convenio", grupo: "no_aplica",
          resumen: "Ya tiene un convenio aplicado, no se le pone otro.",
          pasos: [P.fila, P.candado, P.crm, P.orden, P.catalogo, P.vigencia,
            Object.assign({}, P.previo, { status: 200, res: { found: true, appliedPeriod: "2025-2" },
              decision: { tipo: "para", codigo: "ya_aplicado", grupo: "no_aplica", texto: "Ya tiene un convenio aplicado (período 2025-2) y no es SENA." } })],
          cierre: final("ya_aplicado", "no_aplica", "No se aplica: ya tiene un convenio", "Se detiene aquí: ni se pide App360 ni se guarda. (Si el convenio fuera del SENA, que se renueva cada período, no frenaría)."),
        },
        {
          id: "crm", nombre: "No está en el CRM", grupo: "no_aplica",
          resumen: "El CRM no tiene un contacto con esa cédula.",
          pasos: [P.fila, P.candado,
            Object.assign({}, P.crm, { status: 204, res: "(sin cuerpo: «no hay resultados»)",
              decision: { tipo: "para", codigo: "sin_contacto_crm", grupo: "no_aplica", texto: "Un 204 es «sin resultados» (negocio), no un error." } })],
          cierre: final("sin_contacto_crm", "no_aplica", "No se aplica: no está en el CRM", "Es lo más común con datos de prueba que no existen en el Zoho de sandbox. Cuenta como terminado."),
        },
        {
          id: "orden", nombre: "La orden ya trae descuento", grupo: "revision_manual",
          resumen: "La orden ya tiene un descuento: lo revisa una persona.",
          pasos: [P.fila, P.candado, P.crm,
            Object.assign({}, P.orden, { res: { data: [Object.assign({}, orden, { discountValue: 10 })] },
              decision: { tipo: "para", codigo: "orden_con_descuento", grupo: "revision_manual", texto: "discountValue = 10 > 0: la orden ya trae un descuento." } })],
          cierre: final("orden_con_descuento", "revision_manual", "A revisión manual", "No se aplica ni se frena el aviso. Un humano decide: quizá ese descuento ya sea el anticipado (pendiente de confirmar cuántas órdenes lo traen)."),
        },
        {
          id: "falla", nombre: "Un sistema se cae", grupo: "error_tecnico",
          resumen: "App360 no responde: nunca se toma por «no cumple».",
          pasos: [P.fila, P.candado, P.crm, P.orden, P.catalogo, P.vigencia, P.previo,
            Object.assign({}, P.antiguo, { status: 503, res: "Service Unavailable",
              decision: { tipo: "para", codigo: "error_tecnico", grupo: "error_tecnico", texto: "App360 no respondió (503): no se sabe si es antiguo." } })],
          cierre: final("error_tecnico", "error_tecnico", "Error técnico (etapa app360)", "Se anota la etapa y se reintenta en otra corrida repitiendo la ventana. Aviso: no sale mientras haya errores técnicos. Tras 10 fallos seguidos de la misma etapa, la evaluación se detiene."),
        },
        {
          id: "incierto", nombre: "El guardado responde raro", grupo: "error_tecnico",
          resumen: "Responde 200 pero sin ticket: no se da por aplicado.",
          pasos: [P.fila, P.candado, P.crm, P.orden, P.catalogo, P.vigencia, P.previo, P.antiguo, P.programas, P.promedio(4.2, true), P.formulario, P.reclamar,
            P.guardar("{}", 200, { tipo: "para", codigo: "incierto", grupo: "error_tecnico", texto: "200 sin ticketId ni savedRequestId: no prueba que se creó nada." }),
            P.cerrar("incierto", "", "Incierto: a verificar a mano.", { final: final("incierto", "error_tecnico", "Incierto: se verifica a mano", "No se reintenta sola (podría duplicar el descuento). Suma al freno y FRENA el aviso del período hasta que alguien lo verifique en el sistema financiero."), req: { status: "done", resultado: "incierto", ticketId: "", httpStatus: 200, periodo: "26P04", sinuId: 4821 } })],
          secoFin: { etapa: "guardar", tipo: "local", titulo: "En seco no hay guardado", explica: "Este caso solo ocurre aplicando de verdad. En seco el estudiante se cuenta como candidato.", decision: { tipo: "fin", codigo: "aplicable", grupo: "aplicable", texto: "Candidato (en seco).", consecuencia: "Para ver el caso, activa «Aplicar de verdad»." } },
        },
      ],
    },

    /* ------------------------------------------------------------------ decisiones ----- */
    decisiones: {
      simple: "Cada estudiante termina en UNO de estos resultados. La regla de fondo: ante la duda, no se aplica.",
      reglas: [
        { icono: "🛑", titulo: "Ante la duda, no se aplica", texto: "Un dato que no se puede leer o interpretar nunca se toma como «cumple»." },
        { icono: "🔌", titulo: "Un fallo no es un «no»", texto: "Si un sistema se cae, el estudiante queda en error técnico y se reintenta; nunca se confunde con «sin convenio»." },
        { icono: "🏷️", titulo: "El nombre completo debe coincidir", texto: "Compartir una palabra («instituto») no basta: en producción eso aplicó el convenio de otra entidad a una estudiante." },
        { icono: "🧾", titulo: "La orden es la del período", texto: "No la más reciente de cualquiera. De derechos académicos o mixta, sin educación continuada." },
        { icono: "🔐", titulo: "Nadie recibe dos veces el descuento", texto: "Un candado por (período, cédula) en Firestore. Sin candado no se aplica." },
        { icono: "✉️", titulo: "El aviso sale una sola vez", texto: "Al terminar la última ventana, con todo resuelto, y con un candado por período." },
        { icono: "🙈", titulo: "Los datos personales no salen", texto: "Cédulas, nombres y correos viven solo en memoria durante la corrida; la respuesta lleva conteos." },
        { icono: "🧪", titulo: "En seco por defecto", texto: "Aplicar y avisar arrancan apagados y solo el entorno del servidor los enciende, nunca un mensaje." },
      ],
      grupos: [
        { id: "aplicable", nombre: "Aplicable", icono: "✅", tono: "ok", simple: "Cumple todo: se le crea el descuento." },
        { id: "no_aplica", nombre: "No aplica", icono: "🙅", tono: "neutral", simple: "No le corresponde. Es un resultado final y termina bien." },
        { id: "revision_manual", nombre: "Revisión manual", icono: "👀", tono: "warn", simple: "Hay algo raro: lo decide una persona." },
        { id: "error_tecnico", nombre: "Error técnico", icono: "🔧", tono: "err", simple: "Algo falló: se reintenta. Frena el aviso." },
        { id: "omitido", nombre: "Omitido", icono: "⏩", tono: "info", simple: "No se evaluó en esta corrida." },
      ],
      catalogos: [
        {
          id: "eval", titulo: "Al evaluar", intro: "Resultado de la evaluación de cada estudiante (state.evaluacion_descuentos.resultados).",
          filas: [
            { codigo: "aplicable", grupo: "aplicable", simple: "Cumple los requisitos del convenio.", tecnico: "Pasó todas las etapas. Lleva el formulario (payload) a la fase de aplicar." },
            { codigo: "documento_invalido", grupo: "no_aplica", simple: "La cédula no tiene un formato válido.", tecnico: "No son 5 a 15 dígitos ASCII. No se consulta ningún sistema (un «CC» o «CEDULA» es un tipo, no una cédula)." },
            { codigo: "sin_contacto_crm", grupo: "no_aplica", simple: "No está en el CRM.", tecnico: "Zoho respondió 204/vacío para esa cédula." },
            { codigo: "sin_convenio_crm", grupo: "no_aplica", simple: "Está en el CRM pero sin convenio anotado.", tecnico: "El contacto no trae Convenio1." },
            { codigo: "sin_orden_periodo", grupo: "no_aplica", simple: "No tiene orden de matrícula de este período.", tecnico: "Ninguna orden con period == período, o 404 de enrollment-orders." },
            { codigo: "sin_convenio_catalogo", grupo: "no_aplica", simple: "El catálogo no tiene ese convenio para ese período y modalidad.", tecnico: "academic-alliances vacío o 404. Si pasa mucho, revisa sinónimos o DESCUENTOS_COINCIDENCIA." },
            { codigo: "fuera_de_vigencia", grupo: "no_aplica", simple: "El convenio no está vigente hoy.", tecnico: "Hoy (Colombia, UTC-5) fuera de startDate–endDate." },
            { codigo: "ya_aplicado", grupo: "no_aplica", simple: "Ya tiene un convenio aplicado.", tecnico: "found con appliedPeriod y el convenio no es SENA. Un 0 sospechoso en una ventana grande puede ser un 404 sin cuerpo de una ruta rota." },
            { codigo: "promedio_insuficiente", grupo: "no_aplica", simple: "Su promedio no alcanza el mínimo del convenio.", tecnico: "promedio < average del convenio." },
            { codigo: "convenio_ambiguo_crm", grupo: "revision_manual", simple: "El CRM trae convenios distintos para la misma cédula.", tecnico: "Más de un nombre de convenio distinto (tras normalizar tildes y mayúsculas)." },
            { codigo: "orden_sin_derechos", grupo: "revision_manual", simple: "Hay órdenes del período pero ninguna es de matrícula.", tecnico: "Ninguna con «DERECHOS ACADEMICOS» o «MIXTO» en la descripción." },
            { codigo: "orden_con_descuento", grupo: "revision_manual", simple: "La orden ya trae un descuento.", tecnico: "discountValue > 0, negativo o ilegible." },
            { codigo: "convenio_no_coincide", grupo: "revision_manual", simple: "El convenio del CRM no coincide con uno del catálogo.", tecnico: "Ninguno con nombre completo igual, varios que coinciden, o solo uno que contiene al otro (sin DESCUENTOS_COINCIDENCIA=contenida)." },
            { codigo: "vigencia_no_verificable", grupo: "revision_manual", simple: "No se pudo interpretar la vigencia del convenio.", tecnico: "Fechas presentes pero ilegibles (ausentes = límite abierto, a propósito)." },
            { codigo: "promedio_no_verificable", grupo: "revision_manual", simple: "No se pudo comprobar el promedio.", tecnico: "Sin promedio registrado, o varios programas activos con notas." },
            { codigo: "datos_incompletos", grupo: "revision_manual", simple: "Faltan datos para armar el descuento.", tecnico: "Sin modalidad, discount fuera de (0,100], average ilegible, o antiguo sin promedio/correo institucional." },
            { codigo: "error_tecnico", grupo: "error_tecnico", simple: "Un sistema falló: se reintenta.", tecnico: "Lleva la etapa: crm, ordenes, catalogo, previo, app360 o idempotencia (etapas_con_error). 10 seguidos de una misma etapa detienen la evaluación." },
            { codigo: "ya_procesado", grupo: "omitido", simple: "Ya se le aplicó (o se rechazó) antes.", tecnico: "Candado done con aplicado o rechazado. Se salta sin gastar llamadas." },
            { codigo: "sin_verificar", grupo: "omitido", simple: "Alguien debe verificarlo a mano antes de seguir.", tecnico: "sending de más de un TTL, o done con incierto. Frena el aviso." },
            { codigo: "en_curso", grupo: "omitido", simple: "Otra corrida lo está procesando.", tecnico: "processing fresco o sending de menos de un TTL. Frena el aviso." },
            { codigo: "no_procesado", grupo: "omitido", simple: "No alcanzó el tiempo de la corrida.", tecnico: "Estaba en curso al agotarse el tiempo; no cuenta para el freno. siguiente_offset apunta al primero." },
          ],
        },
        {
          id: "aplic", titulo: "Al guardar", intro: "Resultado de intentar crear el descuento (state.aplicacion_descuentos.resultados). Solo con aplicar de verdad.",
          filas: [
            { codigo: "seco", grupo: "aplicable", simple: "En seco: se contó, no se guardó.", tecnico: "DESCUENTOS_APLICAR apagado (o SERVICIO_PUBLICO)." },
            { codigo: "aplicado", grupo: "aplicable", simple: "El descuento se creó.", tecnico: "2xx con ticketId o savedRequestId. Candado done/aplicado." },
            { codigo: "rechazado", grupo: "no_aplica", simple: "El sistema financiero lo rechazó por una regla de negocio.", tecnico: "4xx con message. Final: no se reintenta. Cuenta como terminado, pero suma al freno." },
            { codigo: "incierto", grupo: "error_tecnico", simple: "No se sabe si se creó: se verifica a mano.", tecnico: "Timeout, 502/504, 2xx sin ticket, o 2xx con ticket Y error. No se reintenta. Frena el aviso." },
            { codigo: "omitido_duplicado", grupo: "omitido", simple: "Otra corrida lo reclamó antes.", tecnico: "El claim chocó con otro candado. Frena el aviso." },
            { codigo: "sin_idempotencia", grupo: "error_tecnico", simple: "No se pudo reservar el candado: no se aplicó.", tecnico: "Firestore no respondió. Sin candado, no hay descuento." },
          ],
        },
        {
          id: "aviso", titulo: "Al avisar", intro: "Estado del aviso de fin de período (state.notificacion_descuentos.estado).",
          filas: [
            { codigo: "enviada", grupo: "aplicable", simple: "Se avisó a App Experience.", tecnico: "2xx. Candado done: no se repite." },
            { codigo: "ya_notificada", grupo: "omitido", simple: "Ya se había avisado.", tecnico: "Candado done, sending o en curso." },
            { codigo: "omitida", grupo: "omitido", simple: "No se intentó; el «motivo» dice por qué.", tecnico: "Apagada, en seco, faltan variables, el período no terminó, o la ventana no trae el detalle por resultado." },
            { codigo: "incierta", grupo: "error_tecnico", simple: "Pudo haberse enviado: se verifica a mano.", tecnico: "5xx, lectura cortada, plazo de 75 s o error inesperado. No se reintenta sola." },
            { codigo: "rechazada", grupo: "revision_manual", simple: "App Experience lo rechazó; no salió nada.", tecnico: "4xx de negocio. Candado en error: se reintenta repitiendo la última ventana." },
            { codigo: "error_tecnico", grupo: "error_tecnico", simple: "No salió nada; se reintenta.", tecnico: "Login fallido, 401/403/404/405/408/429, redirección o no conectó." },
            { codigo: "sin_idempotencia", grupo: "error_tecnico", simple: "No se pudo reservar el aviso: no se envió.", tecnico: "Firestore no dejó reclamar el envío ni dejar la constancia." },
          ],
        },
      ],
    },

    /* --------------------------------------------------------------------- salida ----- */
    salida: {
      simple: "Cuando el agente termina, devuelve un resumen con CONTEOS (cuántos estudiantes, cuántos aplicaron, qué falló). Nunca devuelve cédulas, nombres ni correos.",
      tecnica: "Las respuestas del /run son una lista de eventos; los resúmenes están en actions.stateDelta de cada evento. El detalle por estudiante vive en claves «temp:» que ADK mantiene solo durante la corrida: no se persisten ni salen por la API.",
      mensajeFinal: "Período 26P04 (api): 778 estudiantes.",
      claves: [
        { clave: "busqueda_estudiantes", paso: "buscador", simple: "Cuántos estudiantes encontró y si la lectura salió bien.", ejemplo: { estado: "ok", fuente: "api", total: 778, paginas: 8, id_de: "api", duplicados: 0, sin_documento: 0 }, nota: "estado: ok · omitida · error. Una lista vacía por un fallo no es lo mismo que un período sin estudiantes." },
        { clave: "evaluacion_descuentos", paso: "evaluador", simple: "Qué decidió de cada estudiante de la ventana, y desde dónde seguir.", ilustrativo: true,
          ejemplo: { periodo: "26P04", fuente: "api", estado: "ok", total: 778, offset: 0, en_ventana: 100, evaluados: 100, pendientes: 0, ya_procesados: 0, restantes: 678, siguiente_offset: 100, siguiente_id: 4920,
            grupos: { aplicable: 31, no_aplica: 60, revision_manual: 7, error_tecnico: 2 },
            resultados: { aplicable: 31, sin_contacto_crm: 38, sin_convenio_crm: 12, promedio_insuficiente: 6, ya_aplicado: 4, convenio_no_coincide: 5, orden_con_descuento: 2, error_tecnico: 2 },
            etapas_con_error: { app360: 2 }, convenios: { "INDUSTRIAS EJEMPLO S.A.S.": { aplicable: 12, no_aplica: 3 }, "(otros convenios con menos de 5 estudiantes)": { aplicable: 19 } } },
          campos: [
            { campo: "estado", para: "ok · parcial · abortada · omitida." },
            { campo: "siguiente_id", para: "Para continuar: mándalo como after_id. Vacío + estado ok + siguiente_offset vacío = el período terminó." },
            { campo: "siguiente_offset", para: "Primer estudiante sin procesar (alternativa posicional)." },
            { campo: "etapas_con_error", para: "Cuántos errores técnicos hubo por etapa. Si hay, repite la ventana con el mismo after_id." },
            { campo: "convenios", para: "Conteo por convenio del CRM, para ver cuáles faltan en el catálogo. Los de menos de 5 estudiantes van juntos." },
          ],
          nota: "Ejemplo ilustrativo con números coherentes. Con el servicio público, el detalle (grupos, resultados, convenios…) solo sale en «bloques» y el resto lleva detalle_oculto: true." },
        { clave: "aplicacion_descuentos", paso: "aplicador", simple: "Cuántos descuentos se aplicaron (o se aplicarían, en seco).", ilustrativo: true,
          ejemplo: { periodo: "26P04", fuente: "api", modo: "real", estado: "ok", pendientes: 0, candidatos: 31, resultados: { aplicado: 29, rechazado: 1, incierto: 1 } },
          campos: [{ campo: "modo", para: "seco o real." }, { campo: "resultados", para: "aplicado, rechazado, incierto, omitido_duplicado, sin_idempotencia…" }, { campo: "pendientes", para: "Candidatos que quedaron sin guardar: repite la ventana (lo ya aplicado se salta)." }] },
        { clave: "notificacion_descuentos", paso: "notificador", simple: "Si se avisó a App Experience que el período terminó.",
          ejemplo: { periodo: "26P04", estado: "enviada", motivo: "", http: 200 },
          campos: [{ campo: "estado", para: "enviada · incierta · rechazada · error_tecnico · sin_idempotencia · ya_notificada · omitida." }, { campo: "motivo", para: "Por qué no salió (solo nombres y conteos)." }], nota: "Vale null si no había nada que avisar." },
        { clave: "error", paso: "receptor", simple: "Un mensaje legible si el pedido venía mal escrito.", ejemplo: { error: "period inválido: debe ser un código de 1 a 5 letras o números" }, nota: "Ejemplo ilustrativo del formato; el texto exacto lo escribe el receptor." },
      ],
      noSale: ["Cédulas, nombres, correos y celulares", "El formulario del guardado", "Tokens, claves y el correo remitente del aviso", "Detalle por estudiante (solo vive en claves temp:)"],
      continuar: ["Repite el /run con {\"period\": \"…\", \"after_id\": <siguiente_id>} hasta que siguiente_id y siguiente_offset vengan vacíos con estado ok.", "Si una ventana trae etapas_con_error o estado parcial/abortada, repítela con el MISMO after_id en lugar de seguir.", "Corre las ventanas EN ORDEN: el aviso sale al terminar la última y no ve lo que pasó en las anteriores."],
    },

    /* -------------------------------------------------------------- interruptores ----- */
    interruptores: {
      titulo: "¿Qué pasa si enciendo…?",
      lead: "Los interruptores de seguridad y cómo se recorren los períodos grandes.",
      simple: "Hay dos «interruptores de seguridad». Por defecto están apagados y el agente solo cuenta. Mueve los interruptores y mira qué haría.",
      switches: [
        { id: "aplicar", variable: "DESCUENTOS_APLICAR", label: "Aplicar descuentos de verdad", simple: "Apagado: solo cuenta a quién se lo aplicaría. Encendido: crea el descuento (no se puede deshacer).", defecto: false },
        { id: "avisar", variable: "NOTIFICACION_ENVIAR", label: "Avisar a App Experience al terminar", simple: "Independiente del anterior. Avisar y aplicar son decisiones distintas.", defecto: false },
        { id: "publico", variable: "SERVICIO_PUBLICO", label: "Servicio público (lo decide el deploy)", simple: "La escribe el deploy cuando el servicio es público; nadie la configura a mano. Excepción: dev público con DEV_PUBLICO_CON_ACCIONES.", defecto: false },
      ],
      presets: [
        { nombre: "Por defecto (seguro)", valores: { aplicar: false, avisar: false, publico: false } },
        { nombre: "Dev hoy (25-nov)", valores: { aplicar: true, avisar: true, publico: false } },
        { nombre: "Público sin excepción", valores: { aplicar: true, avisar: true, publico: true } },
      ],
      reglas: [
        { cuando: { publico: true }, resultados: [{ titulo: "Aplicador", texto: "Cuenta en seco AUNQUE esté encendido (log APLICADOR_FUERZA_SECO).", tono: "ok" }, { titulo: "Notificador", texto: "No avisa: «omitida» (log NOTIFICADOR_SERVICIO_PUBLICO).", tono: "ok" }], nota: "Un servicio público nunca aplica ni avisa, aunque alguien encienda las variables a mano con gcloud." },
        { cuando: { aplicar: false }, resultados: [{ titulo: "Aplicador", texto: "Solo cuenta a quién se lo aplicaría («seco»). No toca Firestore ni la API de guardado.", tono: "ok" }, { titulo: "Notificador", texto: "No avisa: en seco no se aplicó nada y no hay de qué avisar («omitida»).", tono: "ok" }], nota: "Es el modo seguro: el servicio solo lee y cuenta." },
        { cuando: { aplicar: true, avisar: false }, resultados: [{ titulo: "Aplicador", texto: "Crea los descuentos de verdad, con candado por (período, cédula).", tono: "warn" }, { titulo: "Notificador", texto: "Apagado: no avisa (el resumen dice «apagada»).", tono: "ok" }], nota: "Exige Firestore e IDEMPOTENCY_HMAC_KEY fija ANTES del primer aplicar real. Solo contra APIs de QA mientras se ensaya." },
        { cuando: { aplicar: true, avisar: true }, resultados: [{ titulo: "Aplicador", texto: "Crea los descuentos de verdad, con candado por (período, cédula).", tono: "warn" }, { titulo: "Notificador", texto: "Avisa UNA vez, al terminar la última ventana, si no quedó nada pendiente.", tono: "warn" }], nota: "Es lo único irreversible. Cualquiera con la URL dispara corridas reales si el servicio está abierto." },
      ],
    },

    /* ----------------------------------------------------------------- calculadoras ----- */
    calculadoras: [
      {
        id: "ventanas", titulo: "Períodos grandes: se procesa por ventanas",
        simple: "Un período puede tener más de 11.000 estudiantes. No se hace de un golpe: el agente procesa una «ventana» (100 por defecto) y dice desde dónde seguir. Mueve los números para ver cuántas corridas hacen falta.",
        inputs: [
          { id: "total", label: "Estudiantes del período", min: 1, max: 20000, paso: 10, valor: 11640, nota: "26V05 trae 11.640; el tope es 20.000." },
          { id: "ventana", label: "DESCUENTOS_MAX_ESTUDIANTES", min: 1, max: 500, paso: 1, valor: 100, nota: "Estudiantes por corrida." },
          { id: "porPagina", label: "ESTUDIANTES_POR_PAGINA", min: 1, max: 500, paso: 1, valor: 100, nota: "Filas por página al leer de App Experience." },
          { id: "T", label: "DESCUENTOS_TIEMPO_MAX_SEGUNDOS", min: 10, max: 190, paso: 5, valor: 180, nota: "Por fase (máx. 190)." },
        ],
        visual: function (v) {
          const total = Math.ceil(v.total / v.ventana), n = function (x) { return x.toLocaleString("es-CO"); };
          return {
            total: total, unidad: "Ventana", marca: "✉", ultima: "Última ventana: aquí, y solo aquí, sale el aviso.",
            texto: function (k) {
              const a = (k - 1) * v.ventana + 1, b = Math.min(v.total, k * v.ventana);
              return "Ventana " + n(k) + ": estudiantes " + n(a) + " a " + n(b) + " de " + n(v.total) + ". " +
                (k === total ? "Es la última: no queda nadie por procesar." : "Para seguir, se manda after_id = siguiente_id de esta corrida.");
            },
          };
        },
        calcula: function (v) {
          const ventanas = Math.ceil(v.total / v.ventana);
          const paginas = Math.ceil(v.total / v.porPagina);
          const peor = 2 * v.T + 15 + 135 + 60;
          return [
            { label: "Corridas (ventanas) necesarias", valor: ventanas.toLocaleString("es-CO"), nota: "Cada una continúa con after_id = siguiente_id." },
            { label: "Peticiones a App Experience en total", valor: (ventanas * paginas).toLocaleString("es-CO"), nota: "Cada ventana relee la lista ENTERA (" + paginas + " páginas). Si pesa, sube ESTUDIANTES_POR_PAGINA o la ventana.", tono: ventanas * paginas > 5000 ? "warn" : "ok" },
            { label: "Lo máximo que dura una corrida", valor: peor + " s", nota: "2·T + 15 + 135 + 60. Debe quedar bajo el --timeout de Cloud Run (600 s).", tono: peor < 600 ? "ok" : "err" },
            { label: "El aviso solo sale en la ventana", valor: "n.º " + ventanas.toLocaleString("es-CO"), nota: "La última: empieza en el estudiante n.º " + (((ventanas - 1) * v.ventana) + 1).toLocaleString("es-CO") + ". Las anteriores deben haberse resuelto antes." },
          ];
        },
      },
    ],

    /* ------------------------------------------------------------------- variables ----- */
    variables: {
      simple: "La «configuración» del agente: a qué sistemas se conecta y con qué usuario. Los valores reales nunca van en el código.",
      tecnica: "Fuente de verdad: infra/validar_deploy.py (tabla SECCIONES) decide qué variables lleva el servicio, cuáles son secretos y qué se valida antes del deploy. infra/variables.develop.example se genera de ahí.",
      grupos: ["App Experience", "Zoho CRM", "API de alianzas", "App360", "Aplicar y avisar", "Ventanas y tiempos", "Firestore", "Entorno y deploy"],
      lista: [
        { n: "APPEXPERIENCE_API_URL", g: "App Experience", t: "variable", ob: true, d: "", c: "Base de la API CON /api/v2. Sin ella el buscador queda «omitida»." },
        { n: "APPEXPERIENCE_API_USERNAME", g: "App Experience", t: "credencial", ob: true, d: "", c: "Usuario técnico del agente." },
        { n: "APPEXPERIENCE_API_PASSWORD", g: "App Experience", t: "credencial", ob: true, d: "", c: "Clave del usuario técnico." },
        { n: "ESTUDIANTES_POR_PAGINA", g: "App Experience", t: "variable", ob: false, d: "100", c: "De 1 a 500; si no es un número se usa 100." },
        { n: "NOTIFICACION_SENDER_EMAIL", g: "App Experience", t: "variable", ob: false, d: "", c: "Correo remitente del aviso. Solo hace falta con NOTIFICACION_ENVIAR. Sin valor por defecto." },
        { n: "ZOHO_CRM_API_BASE_URL", g: "Zoho CRM", t: "variable", ob: true, d: "", c: "Termina en /crm/<versión>." },
        { n: "ZOHO_CRM_API_TOKEN_URL", g: "Zoho CRM", t: "variable", ob: false, d: "", c: "OAuth propio (con las tres de abajo)." },
        { n: "ZOHO_CRM_API_REFRESH_TOKEN", g: "Zoho CRM", t: "secreto", ob: false, d: "", c: "" },
        { n: "ZOHO_CRM_API_CLIENT_ID", g: "Zoho CRM", t: "secreto", ob: false, d: "", c: "" },
        { n: "ZOHO_CRM_API_CLIENT_SECRET", g: "Zoho CRM", t: "secreto", ob: false, d: "", c: "" },
        { n: "ZOHO_CRM_API_GRANT_TYPE", g: "Zoho CRM", t: "variable", ob: false, d: "refresh_token", c: "" },
        { n: "ZOHO_TOKEN_WEBHOOK_URL / _USER / _PASS", g: "Zoho CRM", t: "credencial", ob: false, d: "", c: "Alternativa al OAuth propio: el webhook que emite el token." },
        { n: "API_BASE_URL", g: "API de alianzas", t: "variable", ob: true, d: "", c: "SIN /api/v1: cada llamada lo agrega." },
        { n: "API_USERNAME", g: "API de alianzas", t: "credencial", ob: true, d: "", c: "" },
        { n: "API_PASSWORD", g: "API de alianzas", t: "credencial", ob: true, d: "", c: "" },
        { n: "API_360_URL", g: "App360", t: "variable", ob: true, d: "", c: "CON /api/v1." },
        { n: "API_360_USERNAME", g: "App360", t: "credencial", ob: true, d: "", c: "" },
        { n: "API_360_PASSWORD", g: "App360", t: "credencial", ob: true, d: "", c: "" },
        { n: "DESCUENTOS_APLICAR", g: "Aplicar y avisar", t: "variable", ob: false, d: "apagado", c: "on · true · 1 · si · sí · yes encienden; cualquier otra cosa = en seco. Solo el entorno del servidor." },
        { n: "NOTIFICACION_ENVIAR", g: "Aplicar y avisar", t: "variable", ob: false, d: "apagado", c: "Mismos valores afirmativos. Independiente de DESCUENTOS_APLICAR." },
        { n: "DESCUENTOS_COINCIDENCIA", g: "Aplicar y avisar", t: "variable", ob: false, d: "exacta", c: "exacta o contenida (uno contiene al otro con 2+ palabras)." },
        { n: "DESCUENTOS_MAX_ESTUDIANTES", g: "Ventanas y tiempos", t: "variable", ob: false, d: "100", c: "Tamaño de la ventana." },
        { n: "DESCUENTOS_TIEMPO_MAX_SEGUNDOS", g: "Ventanas y tiempos", t: "variable", ob: false, d: "180", c: "Máx. 190, por fase. No lo subas sin cambiar el --timeout de Cloud Run." },
        { n: "DESCUENTOS_CONCURRENCIA", g: "Ventanas y tiempos", t: "variable", ob: false, d: "4", c: "Máx. 16: el CRM y las APIs tienen sus propios límites." },
        { n: "IDEMPOTENCY_ENABLED", g: "Firestore", t: "variable", ob: false, d: "true", c: "Sin candado (o en false) NO se aplica nada." },
        { n: "IDEMPOTENCY_HMAC_KEY", g: "Firestore", t: "secreto", ob: false, d: "", c: "Fíjala ANTES del primer aplicar real y no la cambies: rotarla a mitad de un período duplicaría descuentos." },
        { n: "IDEMPOTENCY_COLLECTION", g: "Firestore", t: "variable", ob: false, d: "descuentos_anticipados_idempotency", c: "" },
        { n: "IDEMPOTENCY_LOCK_TTL_SECONDS", g: "Firestore", t: "variable", ob: false, d: "900", c: "Cuándo un candado «processing» se considera vencido." },
        { n: "GOOGLE_CLOUD_PROJECT", g: "Firestore", t: "variable", ob: true, d: "", c: "Proyecto GCP." },
        { n: "FIRESTORE_DATABASE", g: "Firestore", t: "variable", ob: true, d: "categorizador-dev", c: "Base con nombre: no existe la (default); hay una por entorno." },
        { n: "ENVIRONMENT", g: "Entorno y deploy", t: "variable", ob: true, d: "dev", c: "dev | prod; la fija el CI según la rama." },
        { n: "ESTUDIANTES_VISIBLES", g: "Entorno y deploy", t: "variable", ob: false, d: "apagado", c: "SOLO local (adk web): copia cédulas al estado. NUNCA en Cloud Run." },
        { n: "SERVICIO_PUBLICO", g: "Entorno y deploy", t: "variable", ob: false, d: "—", c: "La escribe el deploy cuando el servicio es público; no se configura a mano." },
        { n: "DEV_PUBLICO_CON_ACCIONES", g: "Entorno y deploy", t: "variable", ob: false, d: "—", c: "Variable de develop (CI): deja dev público aunque aplique y avise." },
        { n: "DEV_CONFIRMA_APIS_DE_QA", g: "Entorno y deploy", t: "variable", ob: false, d: "—", c: "Variable de develop (CI): confirma a propósito que las APIs son de QA." },
      ],
    },

    /* -------------------------------------------------------------------- glosario ----- */
    glosario: [
      { t: "Agente ADK", alias: ["ADK"], d: "Programa construido con el Agent Development Kit de Google. Aquí es una cadena fija de pasos, sin inteligencia artificial generativa: decide con reglas." },
      { t: "Pipeline / subagente", d: "La cadena de pasos (receptor → buscador → evaluador → aplicador → notificador). Cada paso es un «subagente» que hace una sola cosa." },
      { t: "Período", noAuto: true, d: "Código del período académico, como 26P04 o 2027B. La letra suele indicar la modalidad (V virtual, D distancia, P presencial, A articulación)." },
      { t: "Convenio", noAuto: true, d: "Acuerdo entre CUN y una entidad que da un descuento a sus afiliados: tiene % de descuento, vigencia y a veces un promedio mínimo." },
      { t: "Orden de matrícula", d: "El «recibo» de pago del estudiante en un período. El descuento se aplica sobre esa orden." },
      { t: "CRM (Zoho)", alias: ["Zoho CRM", "Zoho"], d: "Sistema de contactos. Ahí está anotado el convenio de cada estudiante." },
      { t: "App360", d: "Expediente académico del estudiante: antigüedad y promedio." },
      { t: "App Experience", d: "Sistema de CUN que lista las órdenes por período y envía las notificaciones." },
      { t: "En seco (dry-run)", d: "Ejecutar todo el análisis pero sin crear nada. Es el modo por defecto." },
      { t: "Falla cerrado", d: "Principio de diseño: ante la duda o un error, el agente NO hace la acción irreversible." },
      { t: "Idempotencia / candado", alias: ["candados"], d: "Garantía de que repetir una orden no la duplica. Se logra con un documento «candado» por estudiante y período en Firestore." },
      { t: "HMAC", d: "Función que convierte (período + cédula) en un código irreversible; se usa de nombre del candado para no exponer la cédula." },
      { t: "Ventana", alias: ["ventanas"], d: "Tanda de estudiantes que se procesa en una corrida (100 por defecto). Un período grande se recorre en varias ventanas." },
      { t: "after_id / offset", d: "Cómo se pide la siguiente ventana: after_id (por id, recomendado) u offset (por posición)." },
      { t: "Estado de la sesión (state)", d: "Memoria de una corrida de ADK. Las claves que empiezan con temp: viven solo durante la corrida y no se devuelven por la API." },
      { t: "Token Bearer", d: "«Llave temporal» que el agente obtiene al iniciar sesión y manda en cada llamada. Dura cerca de una hora." },
      { t: "ID token (Cloud Run)", d: "Credencial de Google para llamar a un servicio privado de Cloud Run." },
      { t: "Revisión manual", d: "Un caso raro que el agente no resuelve solo: lo decide una persona." },
      { t: "SENA", d: "Su convenio se renueva cada período, así que no se frena por tener un convenio previo." },
      { t: "Estudiante antiguo", d: "Según App360. Al guardar, un antiguo exige promedio y correo institucional." },
    ],

    /* ------------------------------------------------------------------- pendientes ----- */
    faq: [
      { icono: "🤖", p: "¿El agente usa inteligencia artificial?", r: "No. Es una cadena fija de pasos con reglas escritas de antemano. Con los mismos datos siempre decide lo mismo.", t: "ADK sin LLM: los pasos son agentes de código, no de modelo." },
      { icono: "🔒", p: "¿Puede crear descuentos por error?", r: "Por defecto no crea ninguno: arranca «en seco» (solo cuenta). Y aun con «aplicar» encendido, solo lo hace si TODO cuadra y todos los sistemas respondieron bien; ante la duda no aplica.", t: "DESCUENTOS_APLICAR apagado por defecto; falla cerrado. Exige Firestore y el candado, y solo aplica decisiones que pueda comprobar." },
      { icono: "🔁", p: "¿Qué pasa si lo corro dos veces con el mismo período?", r: "No duplica nada: cada estudiante y período tiene un candado. Los que ya se procesaron salen como «ya_procesado» y se saltan. El aviso de fin de período también sale una sola vez.", t: "Candado en Firestore (HMAC de período + cédula) y candado notificacion-<período>. Para repetir el aviso de un período hay que borrar su candado." },
      { icono: "🔌", p: "¿Y si un sistema se cae a mitad de la corrida?", r: "El estudiante afectado queda en «error_tecnico» (nunca se confunde con «no le toca») y se reintenta repitiendo la ventana. Si fallan 10 seguidos en la misma etapa, el agente se detiene.", t: "Un fallo del CRM, de las APIs o de App360 se anota como error_tecnico de su etapa (etapas_con_error)." },
      { icono: "🧱", p: "¿Por qué se procesa por ventanas?", r: "Un período puede tener más de 11.000 estudiantes y una corrida tiene tiempo limitado. Por eso se hace por tandas de 100 y cada respuesta dice desde dónde seguir.", t: "DESCUENTOS_MAX_ESTUDIANTES=100. 2·T + 15 + 135 + 60 debe quedar bajo el --timeout de 600 s de Cloud Run. Se continúa con after_id." },
      { icono: "🏁", p: "¿Cómo sé que el período ya terminó?", r: "Cuando la respuesta trae el estado «ok» y no trae «siguiente_id» ni «siguiente_offset»: ya no queda nadie por procesar." },
      { icono: "🙈", p: "¿El agente guarda o muestra datos personales?", r: "No. Las respuestas llevan solo conteos. Las cédulas, nombres y correos viven en la memoria de la corrida y desaparecen al terminar.", t: "Claves temp: del estado de ADK: no se persisten ni salen en los eventos. Los logs llevan la cédula enmascarada o ids de fila." },
      { icono: "✉️", p: "¿Quién avisa a los estudiantes?", r: "El agente no escribe a los estudiantes: le avisa UNA vez a App Experience que el período terminó, y es App Experience quien notifica.", t: "POST orders-by-period/send con {period, senderEmail}. Apagado por defecto (NOTIFICACION_ENVIAR)." },
      { icono: "❓", p: "¿Qué significa «incierto»?", r: "Que el agente mandó crear el descuento pero no sabe si se creó (tardó demasiado, el sistema falló o dijo «ok» sin dar número de ticket). No lo reintenta solo para no duplicarlo: una persona lo verifica y, mientras tanto, no sale el aviso.", t: "Timeout, 502/504, 2xx sin ticketId/savedRequestId, o con ticket Y error. Un humano lo verifica en el sistema financiero: si se creó deja el candado en done/aplicado; si no, lo borra." },
      { icono: "▶️", p: "¿Quién lo dispara?", r: "Alguien o algo tiene que mandarle el período: App Experience, un script o Pub/Sub. Quién lo hará de forma regular para los períodos grandes todavía está por decidir." },
      { icono: "🧪", p: "¿Puedo probarlo sin riesgo?", r: "Sí: «en seco» (el modo por defecto) solo lee y cuenta. La regla de oro: nunca encender «aplicar» contra la API de producción mientras se ensaya, porque los estudiantes pueden ser personas reales." },
    ],

    pendientes: {
      simple: "Lo que todavía no se ha comprobado con los sistemas reales. Se muestra a propósito: una documentación honesta dice dónde no está segura.",
      fecha: "2026-11-25",
      items: [
        { tono: "warn", t: "Un período grande", d: "La paginación se probó con períodos de 1 y 2 estudiantes en dev. Falta uno grande (11.640) para ver la paginación real y el tiempo." },
        { tono: "warn", t: "Estudiantes que existan en el CRM de sandbox", d: "Todo lo probado en dev salió «sin_contacto_crm»: faltan decisiones reales (aplicable, no_aplica, revisión)." },
        { tono: "warn", t: "Qué responde el guardado cuando funciona", d: "Solo cuenta como aplicado con ticketId o savedRequestId. Si la API real responde éxito sin ellos, todo saldría «incierto» y el freno cortaría tras 10 (se vería con 1 o 2 estudiantes)." },
        { tono: "warn", t: "Qué hace App Experience con el aviso", d: "El primer envío real (2027B, 25-nov) respondió 200 en 2,6 s. Falta saber a quién le llega y cuánto tarda con un período grande (el plazo es 75 s)." },
        { tono: "warn", t: "El 404 de negocio del convenio previo", d: "Si el backend lo responde con cuerpo vacío es indistinguible de una ruta rota. Vigila que ya_aplicado no sea 0 en una ventana grande." },
        { tono: "info", t: "Qué es «document» en las órdenes", d: "No se sabe si es la cédula o un código de tipo de documento, por eso no se comprueba que la orden sea de la cédula consultada." },
        { tono: "info", t: "Qué significa appliedPeriod", d: "Llega como «2025-2», no como «26P04», y hoy cualquier valor frena. Si ya_aplicado es muy alto, revisa esta regla." },
        { tono: "err", t: "Dev abierto con aplicar y avisar encendidos", d: "Decisión del usuario (25-nov) para que App Experience pruebe sin token. Cualquiera con la URL dispara corridas reales. Para cerrarlo: poner DEV_PUBLICO_CON_ACCIONES en «no» y desplegar." },
        { tono: "warn", t: "Fix de candados huérfanos sin desplegar", d: "La revisión de dev que corre es anterior al arreglo (el 25-nov) y a la guarda de servicio público. Hay que desplegar y revisar antes los «sending» e «incierto» de Firestore." },
        { tono: "info", t: "Concurrencia de Cloud Run en 80", d: "Se quería 10. Cada /run relee el período entero; 40 simultáneos de un período grande subieron el servidor a ~500 MB." },
        { tono: "neutral", t: "Prod sin desplegar", d: "Un push a main despliega a prod: no se hace sin decisión explícita." },
      ],
    },
  };
})();

