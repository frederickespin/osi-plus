import { useRef, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { AdministrationHelp } from "@/administration/AdministrationHelp";
import { COMPACT_FORM_FIELD } from "@/components/ui/compact-form";
import { WAREHOUSE_BUTTON } from "./configurationUi";
import { displayWarehouseRouteIdentifier, emptyWarehouseRoute, normalizeWarehouseRouteIdentifier, warehouseRouteFormats, type WarehouseRouteDraft, type WarehouseRouteNode, type WarehouseRouteOrigin, type WarehouseRoutePlan } from "./routeDraft";
import { SHEET_KIND_LABELS, SHEET_KINDS } from "./sheetDraft";
import type { WarehouseSheetKind } from "./sheetTypes";

type Props = Readonly<{
  route: WarehouseRouteDraft; plan: WarehouseRoutePlan; warehouseName: string;
  disabled: boolean; provisionalWarehouse: boolean;
  localitiesEnabled?: boolean; localityNumber?: number | null;
  onChange(route: WarehouseRouteDraft): void;
}> & ({ origin: WarehouseRouteOrigin; onAdd?: never; onView?: never } | { origin?: never; onAdd(): void; onView(node: WarehouseRouteNode): void });

function RouteIdentifierInput({ kind, value, disabled, invalid, localitiesEnabled, onChange }: Readonly<{ kind: WarehouseSheetKind; value: string; disabled: boolean; invalid: boolean; localitiesEnabled: boolean; onChange(value: string): void }>) {
  const entering = useRef(false);
  const format = warehouseRouteFormats(localitiesEnabled)[kind];
  return <input
    type="text" inputMode={format.numeric ? "numeric" : "text"} autoCapitalize="characters" autoComplete="off" spellCheck={false}
    aria-label={`Identificador de ${SHEET_KIND_LABELS[kind].toLowerCase()}`} aria-describedby={invalid ? `route-format-${kind} route-error-${kind}` : `route-format-${kind}`} aria-invalid={invalid}
    disabled={disabled} maxLength={format.width} value={value} onChange={(event) => onChange(event.target.value)}
    onFocus={(event) => event.currentTarget.select()}
    onPointerDown={(event) => { entering.current = document.activeElement !== event.currentTarget; }}
    onPointerUp={(event) => { if (entering.current) event.currentTarget.select(); entering.current = false; }}
    onPointerCancel={() => { entering.current = false; }}
    onBlur={() => { entering.current = false; try { onChange(displayWarehouseRouteIdentifier(kind, normalizeWarehouseRouteIdentifier(kind, value, localitiesEnabled), localitiesEnabled)); } catch { /* Retain the text for correction. */ } }}
    className={`${COMPACT_FORM_FIELD} w-20 font-mono tabular-nums`}
  />;
}

const statusLabels = { new: "Nueva", existing: "Existente", staged: "Ya en la hoja", newWarehouse: "Almacén por guardar" };
const statusStyles = { new: "bg-emerald-50 text-emerald-800", existing: "bg-slate-100 text-slate-600", staged: "bg-blue-50 text-blue-800", newWarehouse: "bg-blue-50 text-blue-800" };

function RouteNomenclature({ label, activeKind }: Readonly<{ label: string; activeKind: WarehouseSheetKind | null }>) {
  // Both display formats end with the same five location levels. Preserve the
  // exact characters of the supplied label, including provisional numbers.
  const parts = label.split("-");
  const levels = parts.slice(-SHEET_KINDS.length);
  const [first, second] = parts;
  const prefix = first === "ALM"
    ? [{ key: "warehouse", title: "Almacén", value: `${first}-${second}` }]
    : [{ key: "locality", title: "Localidad", value: first }, { key: "warehouse", title: "Almacén", value: second }];
  const segments = [...prefix, ...SHEET_KINDS.map((kind, index) => ({ key: kind, title: SHEET_KIND_LABELS[kind], value: levels[index] }))];
  return <dl aria-label="Partes de la nomenclatura" className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
    {segments.map(({ key, title, value }) => {
      const omitted = /^0+$/.test(value);
      const active = key === activeKind;
      return <div key={key} data-segment={key} data-active={active} data-omitted={omitted} className={`min-w-0 rounded-sm px-1 py-0.5 ${active ? "bg-sky-100 text-sky-950 ring-1 ring-sky-500" : omitted ? "text-slate-500" : "text-slate-700"}`}>
        <dt className="text-[10px] leading-4">{title}</dt>
        <dd className="font-mono text-xs font-semibold leading-4">{value}{omitted && <span className="sr-only"> · sin este nivel</span>}</dd>
      </div>;
    })}
  </dl>;
}

export default function WarehouseRouteBuilder({ route, plan, warehouseName, disabled, provisionalWarehouse, localitiesEnabled = false, localityNumber = null, origin, onChange, onAdd, onView }: Props) {
  const [activeKind, setActiveKind] = useState<WarehouseSheetKind | null>(null);
  const formats = warehouseRouteFormats(localitiesEnabled);
  const destination = plan.nodes.at(-1);
  const invalidKind = SHEET_KINDS.find((kind) => plan.errors[kind]);
  const complete = plan.valid && plan.activeCount > 0 && plan.newCount === 0 && destination;
  return <section data-testid="warehouse-route-builder" aria-labelledby="warehouse-route-heading" className="rounded border border-slate-200 bg-white p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2"><h3 id="warehouse-route-heading" className="text-sm font-semibold text-slate-800">Crear recorrido de ubicación</h3>
        <AdministrationHelp title="Identificadores de cada nivel">
          <p>Complete los identificadores de las divisiones físicas de esta rama. El nombre de cada ubicación es opcional.</p>
          <p>{localitiesEnabled ? "Por ejemplo, dentro del almacén 4 de la sucursal 1, escriba AA en Estantería y 02 en Bandeja. Con zona, pasillo y posición en cero, la etiqueta es S1-ALM4-000-00-AA-02-0." : "Por ejemplo, una zona TRD y un anaquel AA en el almacén 1 forman ALM-01-TRD-00-AA-0-0. Deje los demás identificadores en cero."}</p>
          <p>Los ceros representan divisiones omitidas. Cada identificador existente se reutiliza dentro de su ubicación superior.</p>
        </AdministrationHelp>
      </div>
      <button type="button" disabled={disabled} onClick={() => { setActiveKind(null); onChange(origin?.route ?? emptyWarehouseRoute(localitiesEnabled)); }} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 disabled:opacity-40"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Limpiar recorrido</button>
    </div>
    <div className="mt-3 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0 xl:col-start-1 xl:row-start-1">
        <div className="hidden grid-cols-[minmax(150px,1fr)_80px_minmax(140px,1.2fr)] gap-x-3 border-b border-slate-100 pb-1 text-[11px] font-semibold text-slate-500 sm:grid"><span>Nivel y formato</span><span>Identificador</span><span>Nombre · opcional</span></div>
        {SHEET_KINDS.map((kind) => {
          const format = formats[kind]; const field = route[kind];
          const fixed = origin?.fixedKinds.includes(kind) ?? false;
          let omitted = false;
          try { omitted = /^0+$/.test(normalizeWarehouseRouteIdentifier(kind, field.identifier, localitiesEnabled)); } catch { /* Display the format error below. */ }
          return <div key={kind} onFocusCapture={() => setActiveKind(kind)} className="grid grid-cols-[minmax(0,1fr)_80px] items-start gap-x-3 gap-y-1 border-b border-slate-100 py-2 focus-within:bg-sky-50 sm:grid-cols-[minmax(150px,1fr)_80px_minmax(140px,1.2fr)]">
            <div><p className="text-xs font-medium leading-4 text-slate-700">{format.label}</p><p id={`route-format-${kind}`} className="mt-0.5 text-[11px] leading-4 text-slate-500">{format.format}<br /><span className="font-mono">{format.zero}</span> = sin este nivel</p></div>
            <RouteIdentifierInput kind={kind} value={field.identifier} disabled={disabled || fixed} invalid={Boolean(plan.errors[kind])} localitiesEnabled={localitiesEnabled} onChange={(identifier) => onChange({ ...route, [kind]: { ...field, identifier } })} />
            <input aria-label={`Nombre de ${SHEET_KIND_LABELS[kind].toLowerCase()}`} disabled={disabled || fixed || omitted} maxLength={160} value={field.name} placeholder={omitted ? "Sin este nivel" : `${SHEET_KIND_LABELS[kind]} · opcional`} onChange={(event) => onChange({ ...route, [kind]: { ...field, name: event.target.value } })} className={`${COMPACT_FORM_FIELD} col-span-2 w-full sm:col-span-1`} />
            {plan.errors[kind] && <p id={`route-error-${kind}`} className="col-span-2 text-[11px] leading-4 text-red-800 sm:col-span-3">{plan.errors[kind]}</p>}
            {activeKind === kind && plan.label && <p className="col-span-full break-words text-xs text-sky-900 xl:hidden"><span className="font-medium">{plan.nodes.map((node) => node.name).join(" › ")}</span> · <code className="break-all">{plan.label}</code></p>}
          </div>;
        })}
        <p className="mt-2 text-[11px] leading-5 text-slate-500">Zona: TRD, A01, 00A o 001. Al escribir 1, se completa como 001 en zona y 01 en pasillo.</p>
      </div>
      <div data-testid="warehouse-route-preview" role="region" aria-label={`Vista previa de ${warehouseName.trim() || "este almacén"}`} className="row-start-1 min-w-0 self-start rounded bg-slate-50 p-3 xl:col-start-2" aria-live="polite">
        <h4 className="text-xs font-semibold text-slate-700">Rama en edición</h4>
        <ol aria-label="Niveles del recorrido" className="mt-1 space-y-1">
          {plan.nodes.map((node, index) => <li key={`${node.kind}-${node.identifier}`} data-testid="warehouse-route-step" data-status={node.status} data-kind={node.kind} style={{ marginInlineStart: index * 8 }} className="flex flex-wrap items-baseline gap-x-2 border-l-2 border-slate-200 pl-2 text-xs text-slate-800">
            <span className={`min-w-0 break-words ${node.kind === activeKind ? "font-semibold text-sky-900" : "font-medium"}`}>{node.name}</span>
            <span className={`rounded px-1 py-0.5 text-[10px] ${statusStyles[node.status]}`}>{statusLabels[node.status]}</span>
            <code className="break-all text-[11px] text-slate-600">{node.label}</code>
          </li>)}
        </ol>
        <p className="mt-2 text-[11px] text-slate-600">{plan.newCount} {plan.newCount === 1 ? "nueva" : "nuevas"} · {plan.existingCount} {plan.existingCount === 1 ? "existente" : "existentes"}{!origin && <> · {plan.stagedCount} ya en la hoja</>}</p>
        <div className="mt-2 border-t border-slate-200 pt-2">
          <h4 className="text-xs font-semibold text-slate-700">Nomenclatura de la ubicación</h4>
          <p data-testid="warehouse-route-label" className={plan.label ? "mt-0.5 break-all font-mono text-sm font-semibold text-[#003366]" : "mt-0.5 text-xs text-red-800"}>{plan.label ?? (invalidKind ? `Revise el campo de ${SHEET_KIND_LABELS[invalidKind].toLowerCase()}` : "Recorrido por revisar")}</p>
          {plan.label && <RouteNomenclature label={plan.label} activeKind={activeKind} />}
          {plan.label && <p className="mt-1 text-[11px] text-slate-600">Los ceros indican niveles omitidos.</p>}
          {localitiesEnabled && localityNumber === null && <p className="mt-1 text-[11px] text-slate-500">Localidad sin asignar. Complete el número en la ficha para formar la etiqueta con S.</p>}
          {provisionalWarehouse && <p className="mt-1 text-[11px] text-slate-500">{localitiesEnabled && localityNumber !== null ? "ALM?" : "ALM-??"} se completará con el número automático al guardar.</p>}
          {origin?.provisional && <p className="mt-1 text-[11px] text-slate-500">La numeración de la ubicación de partida se confirmará al guardar.</p>}
        </div>
        {plan.error && <p role="alert" className="mt-2 text-xs text-red-800">{plan.error}</p>}
        {plan.valid && plan.activeCount === 0 && <p className="mt-2 text-xs text-slate-500">Complete un identificador para incluir ese nivel.</p>}
        {plan.valid && plan.activeCount > 0 && plan.newCount === 0 && <p className="mt-2 text-xs text-slate-600">{origin ? "Este recorrido ya existe. Complete un identificador para añadir otra ubicación." : "Este recorrido ya está completo entre las ubicaciones existentes y las filas de la hoja."}</p>}
      </div>
    </div>
    {!origin && <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="max-w-lg text-[11px] leading-5 text-slate-500">Agregue el recorrido a la hoja; después podrá asignar el uso de cada ubicación. Guardar hoja confirma todas las filas.</p>{complete ? <button type="button" data-testid="warehouse-route-open" disabled={disabled} onClick={() => onView(destination)} className={WAREHOUSE_BUTTON}>{destination.status === "existing" ? "Abrir ubicación existente" : "Ver fila en la hoja"}</button> : <button type="button" onClick={onAdd} disabled={disabled || !plan.valid || plan.newCount === 0} className={WAREHOUSE_BUTTON}><Plus className="h-4 w-4" aria-hidden="true" />Agregar recorrido a la hoja</button>}</div>}
  </section>;
}
