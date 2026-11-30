import { ExampleFields, type SetupLesson } from "@/administration/AdministrationSetupGuide";

type Topic = "spaces" | "uses" | "custody" | "controls" | "repeated";

const basicLocations: SetupLesson = {
  title: "Agregar una ubicación dentro del almacén",
  purpose: "Registra cada división física en la fila del lugar que la contiene.",
  steps: [
    <>Abre <strong>Almacenes → Espacios y ubicaciones</strong>. Busca el almacén y pulsa el <strong>+</strong> de su fila.</>,
    <>En <strong>Nueva ubicación</strong>, escribe <strong>Zona de guardamuebles</strong> en <strong>Nombre de la ubicación</strong>. Comprueba que <strong>Dentro de</strong> muestre el almacén, elige <strong>Zona</strong> en <strong>Tipo de ubicación</strong> y pulsa <strong>Guardar ubicación</strong>.</>,
    <>Para registrar un anaquel, pulsa el <strong>+</strong> de <strong>Zona de guardamuebles</strong>. Escribe <strong>Anaquel de la entrada</strong> y elige <strong>Estantería</strong>. Antes de pulsar <strong>Guardar ubicación</strong>, comprueba en la vista previa que el anaquel aparezca dentro de esa zona.</>,
    <>Despliega la zona en el listado. Para agregar un nivel al anaquel, usa el <strong>+</strong> de la estantería, escribe el nombre del nivel, elige <strong>Nivel</strong> y guarda.</>,
  ],
  example: <ExampleFields rows={[["Dentro de", "Zona de guardamuebles"], ["Nombre de la ubicación", "Anaquel de la entrada"], ["Tipo de ubicación", "Estantería"]]} />,
  check: "Para crear otra zona al mismo nivel, vuelve al + del almacén. Para agregar un segundo anaquel en la zona, usa el + de la zona. Cada tipo aparece una sola vez en el recorrido hasta una ubicación.",
};

const sheetLocations: SetupLesson = {
  title: "Agregar una ubicación dentro del almacén",
  purpose: "Prepara las divisiones físicas en las filas de la hoja y guárdalas juntas.",
  steps: [
    <>En <strong>Almacenes → Espacios y ubicaciones</strong>, abre el almacén con el <strong>lápiz</strong>.</>,
    <>En <strong>Estructura de ubicaciones</strong>, pulsa <strong>Agregar fila</strong>. Selecciona <strong>Zona</strong> en Tipo y el almacén en <strong>Dentro de</strong>. Escribe <strong>Zona de guardamuebles</strong> en Nombre.</>,
    <>Agrega otra fila. Selecciona <strong>Estantería</strong>, elige como ubicación superior la zona que acabas de preparar y escribe <strong>Anaquel de la entrada</strong>.</>,
    <>Revisa las filas y pulsa <strong>Guardar hoja</strong>. Al volver al listado, despliega el almacén y la zona.</>,
  ],
  example: <ExampleFields rows={[["Zona", "Zona de guardamuebles"], ["Estantería dentro de la zona", "Anaquel de la entrada"]]} />,
  check: "Comprueba que la estantería aparezca dentro de Zona de guardamuebles. Para crear una segunda estantería en esa zona, usa el + de la misma zona.",
};

export function warehouseGuideWithoutLocalities(hasSheet: boolean, hasRoutes: boolean): Partial<Record<Topic, SetupLesson>> {
  const lessons: Partial<Record<Topic, SetupLesson>> = {
    spaces: hasSheet ? sheetLocations : basicLocations,
    uses: {
      title: "Crear un uso de área",
      purpose: "Registra una finalidad y asígnala a cada espacio que vaya a utilizarse para ese trabajo.",
      steps: [
        <>En <strong>Almacenes → Configuración</strong>, busca el uso en <strong>Usos de áreas</strong>. Si ya existe, pasa a asignarlo.</>,
        <>Pulsa <strong>Nuevo uso</strong>. En <strong>Nombre del uso</strong>, escribe <strong>Guardamuebles</strong>. En <strong>Destino orientativo</strong>, elige <strong>Almacenamiento de clientes</strong> y pulsa <strong>Guardar cambios</strong>.</>,
        <>Vuelve a <strong>Espacios y ubicaciones</strong>. En la fila del almacén o de la ubicación, abre el <strong>engranaje</strong>. Selecciona <strong>Guardamuebles</strong> en <strong>Uso del área</strong> y pulsa <strong>Guardar cambios</strong>.</>,
      ],
      example: <ExampleFields rows={[["Nombre del uso", "Guardamuebles"], ["Destino orientativo", "Almacenamiento de clientes"]]} />,
      check: "En el listado, comprueba el uso de esa fila. Las ubicaciones interiores pueden tener usos diferentes.",
    },
    custody: {
      title: "Preparar una zona de salida",
      purpose: "Identifica la zona de piso donde esperarán los bultos que el cliente retirará por exceder su espacio contratado.",
      steps: [
        hasSheet
          ? <>En <strong>Espacios y ubicaciones</strong>, edita el almacén con el lápiz. Pulsa <strong>Agregar fila</strong>, elige <strong>Zona</strong>, selecciona el almacén en <strong>Dentro de</strong> y escribe <strong>Salida temporal</strong> en Nombre. Pulsa <strong>Guardar hoja</strong>.</>
          : <>En <strong>Espacios y ubicaciones</strong>, pulsa el <strong>+</strong> del almacén. En <strong>Nombre de la ubicación</strong>, escribe <strong>Salida temporal</strong>. Comprueba el almacén en <strong>Dentro de</strong>, elige <strong>Zona</strong> y pulsa <strong>Guardar ubicación</strong>.</>,
        <>En <strong>Administración → Accesos a almacenes → Recepción</strong>, elige ese almacén y selecciona su ubicación activa en <strong>Salida temporal de excedentes</strong>.</>,
        <>Revisa el tiempo de descarga, las horas de gracia, el cargo diario y la moneda aprobados para ese almacén. Pulsa <strong>Guardar</strong>.</>,
      ],
      example: <ExampleFields rows={[["Almacén", "Guardamuebles Santo Domingo"], ["Ubicación de excedentes", "Salida temporal"]]} />,
      check: "Vuelve a seleccionar el almacén en Recepción y comprueba que figure su zona de salida.",
    },
    controls: {
      title: "Editar y comprobar una ubicación",
      purpose: "Usa los iconos de la fila de la ubicación que quieres consultar o cambiar.",
      steps: [
        hasSheet
          ? <>Pulsa el <strong>lápiz</strong> para abrir la hoja y ajustar nombres. Guarda con <strong>Guardar hoja</strong>.</>
          : <>Pulsa el <strong>lápiz</strong> para cambiar el nombre de un almacén o una ubicación. Confirma con <strong>Guardar nombre</strong>.</>,
        <>Abre el <strong>engranaje</strong> para asignar el <strong>Uso del área</strong> o registrar características y notas. Pulsa <strong>Guardar cambios</strong>.</>,
        <>Abre el <strong>escudo</strong> para comprobar si están permitidos los despachos y las recepciones. Si cambias un control, indica el motivo y confirma su alcance.</>,
      ],
      example: <ExampleFields rows={[["Uso del área", "Guardamuebles"], [hasRoutes ? "Capacidad / características" : "Características", "Área techada, acceso por rampa"]]} />,
      check: "Revisa la condición efectiva. Una restricción del almacén o de la zona puede afectar a sus ubicaciones interiores.",
    },
  };
  if (hasSheet) {
    const generator = hasRoutes ? "Crear varias ubicaciones por cantidades" : "Generar recorrido por cantidades";
    lessons.repeated = {
      title: generator,
      purpose: "Prepara una distribución repetida de pasillos, estanterías y niveles en una sola hoja.",
      steps: [
        <>Abre la hoja del almacén con el lápiz y despliega <strong>{generator}</strong>.</>,
        <>Selecciona el lugar de partida en <strong>Dentro de</strong>. Introduce 2 pasillos, 3 estanterías por pasillo y 4 niveles por estantería. Deja las demás cantidades en cero.</>,
        <>Comprueba el total, pulsa <strong>Agregar filas generadas</strong> y termina con <strong>Guardar hoja</strong>.</>,
      ],
      example: <ExampleFields rows={[["Pasillos", "2"], ["Estanterías", "6 en total"], ["Niveles", "24 en total"]]} />,
      check: "En este ejemplo, la hoja debe mostrar 32 filas antes de guardar.",
    };
  }
  return lessons;
}
