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

export const quantitiesLesson: SetupLesson = {
  title: "Crear varias ubicaciones por cantidades",
  purpose: "Registra varias ubicaciones cuando la distribución se repite dentro del mismo almacén, zona o anaquel.",
  steps: [
    <>Pulsa el <strong>+</strong> de la fila donde empiezan las ubicaciones y elige <strong>Por cantidades</strong>.</>,
    <>Desde un almacén, escribe <strong>2</strong> pasillos, <strong>3</strong> estanterías por pasillo y <strong>4</strong> bandejas por estantería. Deja las demás cantidades en cero.</>,
    <>Revisa el total de <strong>32 ubicaciones</strong> y pulsa <strong>Guardar ubicaciones</strong>. La distribución aparece directamente en el listado.</>,
  ],
  example: <ExampleFields rows={[["Pasillos", "2"], ["Anaqueles", "6 en total"], ["Bandejas", "24 en total"]]} />,
  check: "Si solo necesitas más bandejas para un anaquel existente, usa el + de ese anaquel e indica cuántas bandejas vas a añadir.",
};

const routeLocations: SetupLesson = {
  title: "Agregar una ubicación dentro del almacén",
  purpose: "Registra las divisiones físicas desde la fila del lugar que las contiene.",
  steps: [
    <>En <strong>Espacios y ubicaciones</strong>, pulsa el <strong>+</strong> del almacén y usa <strong>Individual</strong>.</>,
    <>Escribe <strong>TRD</strong> en zona y <strong>AA</strong> en anaquel. Deja en cero los niveles que quieras omitir. Puedes dejar los nombres en blanco.</>,
    <>Comprueba la etiqueta y pulsa <strong>Guardar ubicación</strong>. El anaquel aparecerá dentro de la zona.</>,
  ],
  example: <ExampleFields rows={[["Zona", "TRD"], ["Anaquel", "AA"]]} />,
  check: "Para añadir otro anaquel a la misma zona, pulsa el + de la zona TRD.",
};

export function warehouseGuideWithoutLocalities(hasSheet: boolean, hasRoutes: boolean): Partial<Record<Topic, SetupLesson>> {
  const lessons: Partial<Record<Topic, SetupLesson>> = {
    spaces: hasRoutes ? routeLocations : hasSheet ? {
      ...basicLocations,
      steps: [
        <>Pulsa el <strong>+</strong> de la fila del almacén y elige <strong>Individual</strong>.</>,
        <>Selecciona <strong>Zona</strong>, escribe <strong>Zona de guardamuebles</strong> en Nombre y pulsa <strong>Guardar ubicación</strong>.</>,
        <>Para añadir una estantería dentro de esa zona, pulsa el <strong>+</strong> de la zona y elige <strong>Estantería</strong>.</>,
      ],
    } : basicLocations,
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
        <>En <strong>Espacios y ubicaciones</strong>, pulsa el <strong>+</strong> del almacén. {hasRoutes ? <>Escribe <strong>SAL</strong> en Zona y <strong>Salida temporal</strong> en su nombre.</> : <>Elige <strong>Zona</strong> como tipo y escribe <strong>Salida temporal</strong> en Nombre.</>} Pulsa <strong>Guardar ubicación</strong>.</>,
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
  if (hasSheet) lessons.repeated = quantitiesLesson;
  return lessons;
}
