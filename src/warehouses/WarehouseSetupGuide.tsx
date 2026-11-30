import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import AdministrationSetupGuide, { ExampleFields, type SetupLesson } from "@/administration/AdministrationSetupGuide";
import { isWarehouseConfigurationUiEnabled } from "./configurationMode";
import { isWarehouseLocalitiesUiEnabled } from "./localitiesMode";
import { isWarehouseRoutesUiEnabled } from "./routesMode";
import { isWarehouseSheetUiEnabled } from "./sheetMode";
import { warehouseGuideWithoutLocalities } from "./warehouseGuideWithoutLocalities";

const topics = ["branches", "uses", "spaces", "repeated", "custody", "controls"] as const;
type GuideTopic = typeof topics[number];
export type WarehouseSetupTopic = "uses" | "branches";

const labels: Record<GuideTopic, string> = {
  branches: "Sucursales y almacenes",
  uses: "Usos de áreas",
  spaces: "Almacén y ubicaciones",
  repeated: "Ubicaciones por cantidades",
  custody: "Salida de excedentes",
  controls: "Controles de ubicaciones",
};

function branchLessonWithoutLocalities(hasSheet: boolean): SetupLesson {
  return {
    title: "Registrar los almacenes de una sucursal",
    purpose: "Esta vista registra cada almacén individualmente. Elige un nombre que incluya la ciudad o el recinto para encontrar juntos los almacenes de la misma sucursal. La agrupación por Localidad (S1, S2…) requiere la hoja con ese campo habilitado.",
    steps: [
      <>En <strong>Almacenes → Espacios y ubicaciones</strong>, busca la ciudad para revisar los almacenes que ya figuran. Para registrar uno nuevo, pulsa <strong>Nuevo almacén</strong>.</>,
      <>En <strong>Nombre del almacén</strong>, escribe <strong>Guardamuebles Santo Domingo</strong>. Pulsa <strong>{hasSheet ? "Guardar hoja" : "Guardar almacén"}</strong>. El sistema asigna el código y muestra el almacén en el listado.</>,
      <>Si el mismo recinto también tiene un almacén de materiales, pulsa otra vez <strong>Nuevo almacén</strong>, escribe <strong>Materiales Santo Domingo</strong> y guarda. Al buscar <strong>Santo Domingo</strong> encontrarás los dos.</>,
      <>Para otro recinto, registra <strong>Guardamuebles Santiago</strong> con los mismos pasos. Usa la ciudad o un nombre más específico si tienes varias sucursales en esa ciudad.</>,
      <>Si los vehículos salen de esa sucursal, abre <strong>Administración → Motor Logístico → Sedes</strong>. Busca primero la sede. Para darla de alta, pulsa <strong>Nueva sede</strong> (+), completa <strong>Nombre de la sede</strong>, <strong>Tipo de sede</strong> y <strong>Dirección de la sede</strong>. Señala la salida en el mapa y pulsa <strong>Guardar sede</strong>.</>,
    ],
    example: <ExampleFields rows={[
      ["Santo Domingo · efectos de clientes", "Guardamuebles Santo Domingo"],
      ["Santo Domingo · materiales", "Materiales Santo Domingo"],
      ["Santiago · efectos de clientes", "Guardamuebles Santiago"],
    ]} />,
    check: "Comprueba los nombres y códigos en Espacios y ubicaciones. Si registraste la sede en Logística, comprueba allí su dirección y punto de salida. Los dos registros se guardan por separado.",
  };
}

const lessons: Record<GuideTopic, SetupLesson> = {
  branches: {
    title: "Crear una sucursal y registrar sus almacenes",
    purpose: "En Almacenes, la sucursal se identifica por el número de Localidad de su recinto. Aparece en el listado cuando guardas su primer almacén.",
    steps: [
      <>En <strong>Almacenes → Espacios y ubicaciones</strong>, abre el filtro <strong>Localidad</strong> para ver los números en uso. Si el recinto ya existe, usa su número. Para otro recinto, elige uno libre entre 1 y 999.</>,
      <>Pulsa <strong>Nuevo almacén</strong>. En <strong>Nombre del almacén</strong> escribe, por ejemplo, <strong>Guardamuebles Santo Domingo</strong>. En <strong>Localidad</strong>, escribe solo el número. La hoja propone 1; consérvalo si ese recinto es S1. La letra S ya aparece junto al campo.</>,
      <>Elige el <strong>Uso del almacén</strong> y el <strong>Encargado</strong> si los conoces. Puedes registrar los pasillos y anaqueles después. Pulsa <strong>Guardar hoja</strong> y comprueba que el almacén esté bajo <strong>Localidad S1</strong>.</>,
      <>Para añadir <strong>Materiales Santo Domingo</strong> en el mismo recinto, vuelve a pulsar <strong>Nuevo almacén</strong>, cambia el nombre, repite <strong>1</strong> en Localidad y guarda. Cada almacén recibe su propio número ALM.</>,
      <>Para abrir otro recinto, por ejemplo en Santiago, pulsa <strong>Nuevo almacén</strong>, escribe <strong>Guardamuebles Santiago</strong> y cambia el 1 propuesto por <strong>2</strong> si está libre. Pulsa <strong>Guardar hoja</strong>. Los siguientes almacenes de Santiago usarán ese mismo 2.</>,
    ],
    example: <ExampleFields rows={[
      ["Guardamuebles Santo Domingo", "Localidad 1 · S1"],
      ["Materiales Santo Domingo", "Localidad 1 · S1"],
      ["Guardamuebles Santiago", "Localidad 2 · S2"],
    ]} />,
    reference: <details>
      <summary className="cursor-pointer font-semibold text-[#0070a8]">¿También salen vehículos de la sucursal?</summary>
      <p className="mt-1">Su dirección de salida se registra por separado en <strong>Administración → Motor Logístico → Sedes</strong>. Revisa si ya figura. Para crearla, pulsa <strong>Nueva sede</strong>, escribe el nombre y la dirección, elige el tipo y señala en el mapa la entrada de los vehículos. Pulsa <strong>Guardar sede</strong>.</p>
    </details>,
    check: "Filtra por Localidad S1 para ver los dos almacenes de Santo Domingo y por S2 para ver el de Santiago. El número ALM se asigna al guardar y sigue la numeración de toda la empresa.",
  },
  uses: {
    title: "Crear un uso de área",
    purpose: "El uso indica para qué se destina el espacio. Puedes elegir un uso para todo el almacén y asignar otros a sus ubicaciones interiores.",
    steps: [
      <>En <strong>Almacenes → Configuración</strong>, busca el nombre en <strong>Usos de áreas</strong>. Si ya existe, puedes seleccionarlo al editar el almacén.</>,
      <>Pulsa <strong>Nuevo uso</strong>, escribe el <strong>Nombre del uso</strong> y elige el <strong>Destino orientativo</strong>. La descripción es opcional.</>,
      <>Pulsa <strong>Guardar cambios</strong>. En <strong>Espacios y ubicaciones</strong>, selecciona ese uso en la hoja del almacén o en una de sus filas y pulsa <strong>Guardar hoja</strong>.</>,
    ],
    example: <ExampleFields rows={[
      ["Nombre del uso", "Guardamuebles"],
      ["Destino orientativo", "Almacenamiento de clientes"],
      ["Descripción", "Conservación de efectos personales"],
    ]} />,
    check: "Al volver a la hoja, busca Guardamuebles en el desplegable de usos.",
  },
  spaces: {
    title: "Crear el almacén y sus ubicaciones",
    purpose: "Prepara dos niveles contiguos del mismo anaquel. La etiqueta te permitirá encontrar cada nivel en el listado.",
    steps: [
      <>En <strong>Espacios y ubicaciones</strong>, busca el almacén. Abre su <strong>lápiz</strong> si ya existe o pulsa <strong>Nuevo almacén</strong>. Escribe el nombre. Puedes asignar localidad, uso y encargado.</>,
      <>En <strong>Crear recorrido de ubicación</strong>, completa los identificadores físicos. Para el ejemplo, usa el anaquel <strong>AA</strong> y el nivel <strong>02</strong>. Deja en cero las divisiones que no existen.</>,
      <>Comprueba en la vista previa que el recorrido termine en el anaquel <strong>AA</strong>, nivel <strong>02</strong>. Pulsa <strong>Agregar recorrido a la hoja</strong>. Cambia el nivel a <strong>03</strong> y observa ese tramo de la etiqueta. Vuelve a agregar el recorrido para preparar el segundo nivel dentro del mismo anaquel.</>,
      <>Revisa las filas en <strong>Estructura de ubicaciones</strong> y pulsa <strong>Guardar hoja</strong>. Despliega el árbol del almacén o busca la etiqueta para comprobar el resultado.</>,
    ],
    example: <ExampleFields rows={[
      ["Almacén", "Almacén de guardamuebles"],
      ["Localidad", "1 (recinto S1)"],
      ["Zona / pasillo", "000 / 00"],
      ["Estantería / nivel / posición", "AA / 02 / 0"],
    ]} />,
    check: "Si el sistema asignó el almacén 4, la primera etiqueta será S1-ALM4-000-00-AA-02-0 y la segunda terminará en AA-03-0. Usa el número confirmado en tu hoja.",
  },
  repeated: {
    title: "Crear varias ubicaciones por cantidades",
    purpose: "Usa el generador cuando varios pasillos o estanterías compartan la misma distribución física.",
    steps: [
      <>Desde <strong>Espacios y ubicaciones</strong>, abre la hoja del almacén con el lápiz y despliega <strong>Crear varias ubicaciones por cantidades</strong>.</>,
      <>En <strong>Dentro de</strong>, elige el lugar de partida. Escribe las cantidades por nivel. Cada cantidad se aplica dentro de cada elemento del nivel anterior.</>,
      <>Revisa el total, pulsa <strong>Agregar filas generadas</strong> y comprueba la estructura antes de pulsar <strong>Guardar hoja</strong>.</>,
    ],
    example: <ExampleFields rows={[
      ["Pasillos", "2"],
      ["Estanterías por pasillo", "3"],
      ["Niveles por estantería", "4"],
      ["Zona y posición", "0"],
    ]} />,
    check: "En el ejemplo deben aparecer 32 filas en total, repartidas en 2 pasillos, 6 estanterías y 24 niveles.",
  },
  custody: {
    title: "Preparar una zona de salida",
    purpose: "Registra el área de piso donde esperarían los efectos de clientes que excedan el espacio contratado.",
    steps: [
      <>En <strong>Almacenes → Espacios y ubicaciones</strong>, abre el almacén con el lápiz y busca <strong>Crear recorrido de ubicación</strong>.</>,
      <>Escribe <strong>SAL</strong> en Zona y <strong>Salida temporal</strong> en su nombre. Deja en cero el pasillo, la estantería, el nivel y la posición.</>,
      <>Pulsa <strong>Agregar recorrido a la hoja</strong> y luego <strong>Guardar hoja</strong>.</>,
      <>En <strong>Administración → Accesos a almacenes → Recepción</strong>, elige el almacén y selecciona la ubicación activa en <strong>Salida temporal de excedentes</strong>. Revisa descarga, gracia, cargo diario y moneda antes de pulsar <strong>Guardar</strong>.</>,
    ],
    example: <ExampleFields rows={[
      ["Recinto y almacén del ejemplo", "S1 y ALM4"],
      ["Zona", "SAL"],
      ["Etiqueta de la zona de piso", "S1-ALM4-SAL-00-00-00-0"],
    ]} />,
    check: "Al consultar la configuración de Recepción, verifica que Salida temporal de excedentes indique la ubicación del almacén elegido.",
  },
  controls: {
    title: "Editar y comprobar una ubicación",
    purpose: "En Espacios y ubicaciones, busca el lugar por nombre o etiqueta y usa las acciones de su propia fila.",
    steps: [
      <>Usa el <strong>lápiz</strong> para abrir la hoja y ajustar nombres. Con el <strong>signo +</strong> puedes agregar una ubicación dentro de la fila elegida.</>,
      <>Abre el <strong>engranaje</strong> para asignar el uso y anotar características o indicaciones de acceso. Pulsa <strong>Guardar cambios</strong> para conservarlas.</>,
      <>El <strong>escudo</strong> muestra los controles de recepción y despacho y las restricciones heredadas de la zona. Para cambiar un control, escribe el motivo y confirma a qué ubicaciones afecta.</>,
    ],
    example: <ExampleFields rows={[
      ["Uso de la ubicación", "Guardamuebles"],
      ["Capacidad / características", "6 m³, acceso por rampa"],
    ]} />,
    check: "La capacidad anotada describe el espacio físico. Si solo ves «Consulta», Administración puede revisar tu permiso para gestionar el catálogo.",
  },
};

export default function WarehouseSetupGuide({ activeTopic = "branches", triggerContainer, children }: {
  activeTopic?: WarehouseSetupTopic;
  triggerContainer?: HTMLElement | null;
  children: ReactNode;
}) {
  const hasLocalities = isWarehouseLocalitiesUiEnabled();
  const hasSheet = isWarehouseSheetUiEnabled();
  const hasConfiguration = isWarehouseConfigurationUiEnabled();
  const visibleTopics = topics.filter((topic) => (hasSheet || topic !== "repeated")
    && (hasConfiguration || (topic !== "controls" && topic !== "uses")));
  const visibleLessons = hasLocalities ? lessons : {
    ...lessons,
    branches: branchLessonWithoutLocalities(hasSheet),
    ...warehouseGuideWithoutLocalities(hasSheet, isWarehouseRoutesUiEnabled()),
  };
  return <AdministrationSetupGuide<GuideTopic> title="Almacenes" triggerContainer={triggerContainer}
    navigation={null} activeTopic={visibleTopics.includes(activeTopic) ? activeTopic : "branches"} topics={visibleTopics}
    setupOrder={visibleTopics} labels={hasLocalities ? labels : { ...labels, spaces: "Ubicaciones del almacén" }} lessons={visibleLessons}
    panelActions={<a href={`${import.meta.env.BASE_URL}guias/almacenes-espacios-y-ubicaciones.pdf`} target="_blank"
      rel="noopener noreferrer" aria-label="Abrir guía en PDF" title="Abrir guía en PDF"
      className="inline-flex h-8 items-center gap-1 rounded px-1.5 text-xs font-semibold text-[#0070a8] hover:bg-sky-50 focus-visible:outline-sky-700">
      <FileText aria-hidden="true" className="size-4" />PDF
    </a>}>
    {children}
  </AdministrationSetupGuide>;
}
