import { useMemo, useState } from "react";
import { ArrowLeft, RefreshCw, Save } from "lucide-react";
import { COMPACT_FORM_FIELD } from "@/components/ui/compact-form";
import { NumericInput } from "@/components/ui/numeric-input";
import { canPlaceWarehouseAddressKind, WAREHOUSE_ADDRESS_LIMITS } from "../../shared/warehouseSheetAddress.js";
import { isWarehouseLocalityNumber } from "../../shared/warehouseLocalityAddress.js";
import type { WarehouseApi } from "./api";
import { WAREHOUSE_BUTTON, WAREHOUSE_PRIMARY_BUTTON } from "./configurationUi";
import type { PendingWarehouseDraft } from "./pendingDraft";
import { planAutomaticLocations, QUANTITY_LABELS } from "./locationQuantityPlan";
import { planWarehouseRoute, warehouseRouteOrigin } from "./routeDraft";
import { EMPTY_GENERATION, SHEET_KINDS, SHEET_KIND_LABELS, warehouseSheetChange, type SheetDraft, type SheetGenerationCounts } from "./sheetDraft";
import type { WarehouseSheet, WarehouseSheetKind, WarehouseSheetSaved } from "./sheetTypes";
import { useWarehouseMutation } from "./useWarehouseMutation";
import WarehouseRouteBuilder from "./WarehouseRouteBuilder";

type Props = Readonly<{
  sheet: WarehouseSheet; parentRef: string; api: WarehouseApi; membershipRef: string; localitiesEnabled: boolean; routesEnabled: boolean;
  onPending(draft: PendingWarehouseDraft | null): void; onSaved(saved: WarehouseSheetSaved): void;
  onUnauthorized(): void; onClose(): void; onRefresh(): void;
}>;

export default function WarehouseLocationRouteEditor({ sheet, parentRef, api, membershipRef, localitiesEnabled, routesEnabled, onPending, onSaved, onUnauthorized, onClose, onRefresh }: Props) {
  const origin = useMemo(() => warehouseRouteOrigin(sheet, parentRef, localitiesEnabled), [sheet, parentRef, localitiesEnabled]);
  const [route, setRoute] = useState(origin.route);
  const [byQuantity, setByQuantity] = useState(false);
  const [counts, setCounts] = useState<SheetGenerationCounts>(EMPTY_GENERATION);
  const [singleName, setSingleName] = useState("");
  const ancestors = ["WAREHOUSE_ROOT", ...origin.ancestors.map((location) => location.kind)];
  const singleKinds = SHEET_KINDS.filter((kind) => canPlaceWarehouseAddressKind(kind, ancestors));
  const [singleKind, setSingleKind] = useState<WarehouseSheetKind>(() => singleKinds[0] ?? "ZONE");
  const [localityNumber, setLocalityNumber] = useState(sheet.localityNumber ?? null);
  const draft = useMemo<SheetDraft>(() => ({
    name: sheet.name, managerMembershipRef: sheet.manager?.membershipRef ?? "", rootAreaUseRef: sheet.rootAreaUseRef ?? "", rows: [],
    ...(localitiesEnabled && localityNumber !== (sheet.localityNumber ?? null) ? { localityNumber } : {}),
  }), [sheet, localityNumber, localitiesEnabled]);
  const plan = useMemo(() => planWarehouseRoute(route, draft, sheet, undefined, { localitiesEnabled, origin }), [route, draft, sheet, localitiesEnabled, origin]);
  const automatic = useMemo(() => planAutomaticLocations(sheet, parentRef, origin,
    byQuantity ? counts : { ...EMPTY_GENERATION, [singleKind]: 1 }, localitiesEnabled, localityNumber),
  [sheet, parentRef, origin, byQuantity, counts, singleKind, localitiesEnabled, localityNumber]);
  const explicitRoute = routesEnabled && !byQuantity;
  const mutation = useWarehouseMutation({ api, membershipRef, onPending, onUnauthorized, onSaved: (saved) => { if ("warehouse" in saved) onSaved(saved); } });
  const canSave = explicitRoute ? plan.valid && plan.newCount > 0 : !automatic.error && automatic.rows.length > 0;
  const submit = () => {
    if (mutation.saving || mutation.conflict || !mutation.uncertain && !canSave) return;
    let rows = explicitRoute ? plan.rows : automatic.rows;
    if (!routesEnabled && !byQuantity && singleName.trim() && rows.length === 1) {
      rows = [{ ...rows[0], name: singleName.trim() }];
    }
    void mutation.submit(warehouseSheetChange({ ...draft, rows }, sheet));
  };
  return <form className="mt-4 min-w-0 space-y-2" onSubmit={(event) => { event.preventDefault(); submit(); }}>
    <header className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
      <button type="button" aria-label="Volver al listado" title="Volver al listado" disabled={mutation.saving} onClick={onClose} className={WAREHOUSE_BUTTON}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>
      <p><span className="text-slate-500">Dentro de </span><strong>{[sheet.name, ...origin.ancestors.map((row) => row.name)].join(" › ")}</strong></p>
      {localitiesEnabled && sheet.localityNumber == null && <label className="ml-auto flex items-center gap-2 text-xs text-slate-600">Localidad (opcional) <span>S</span><input
        aria-label="Número de localidad" className={`${COMPACT_FORM_FIELD} w-16`} type="text" inputMode="numeric" maxLength={3}
        placeholder="—" value={localityNumber ?? ""} disabled={mutation.locked} onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => { const value = event.target.value; if (value === "" || /^\d{1,3}$/.test(value) && isWarehouseLocalityNumber(Number(value))) setLocalityNumber(value === "" ? null : Number(value)); }}
      /></label>}
    </header>
    <div role="group" aria-label="Forma de crear ubicaciones" className="inline-flex gap-1 rounded bg-slate-100 p-1 text-xs font-semibold">
      {[{ label: "Individual", quantity: false }, { label: "Por cantidades", quantity: true }].map((mode) =>
        <button key={mode.label} type="button" aria-pressed={byQuantity === mode.quantity} disabled={mutation.locked} onClick={() => setByQuantity(mode.quantity)}
          className="rounded px-3 py-1.5 text-slate-600 aria-pressed:bg-[#003366] aria-pressed:text-white disabled:opacity-60">{mode.label}</button>)}
    </div>
    {explicitRoute ? <WarehouseRouteBuilder route={route} plan={plan} warehouseName={sheet.name} disabled={mutation.locked} provisionalWarehouse={!sheet.warehouseNumber}
      localitiesEnabled={localitiesEnabled} localityNumber={localityNumber} origin={origin} onChange={setRoute} />
      : <section className="space-y-3 rounded border border-slate-200 bg-white p-3" aria-labelledby="automatic-location-heading">
        <h3 id="automatic-location-heading" className="text-sm font-semibold text-slate-800">{byQuantity ? "Crear por cantidades" : "Nueva ubicación"}</h3>
        {byQuantity ? <>
          <p className="text-xs text-slate-600">Cada cantidad se aplica por cada ubicación del nivel anterior. Deja en cero los niveles que quieras omitir.</p>
          <table className="w-full max-w-xl border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-slate-600"><tr><th className="px-2 py-1">Nivel</th><th className="px-2 py-1">Cantidad</th><th className="px-2 py-1 text-right">A crear</th></tr></thead>
            <tbody>{SHEET_KINDS.filter((kind) => !origin.fixedKinds.includes(kind)).map((kind) => <tr key={kind} className="border-b border-slate-100">
              <th scope="row" className="px-2 py-1 font-medium">{QUANTITY_LABELS[kind]}</th>
              <td className="px-2 py-1"><NumericInput aria-label={`Cantidad de ${SHEET_KIND_LABELS[kind].toLowerCase()}`} min={0} max={WAREHOUSE_ADDRESS_LIMITS[kind]}
                value={counts[kind] || ""} placeholder="0" maxLength={3} disabled={mutation.locked} className={`${COMPACT_FORM_FIELD} w-16 text-right tabular-nums`}
                onChange={(event) => { if (/^\d*$/.test(event.target.value)) setCounts({ ...counts, [kind]: Number(event.target.value) }); }} /></td>
              <td className="px-2 py-1 text-right tabular-nums">{automatic.byKind[kind] ?? "—"}</td>
            </tr>)}</tbody>
          </table>
          {!automatic.error && <p aria-live="polite" className="text-sm font-semibold text-[#003366]">{automatic.total} {automatic.total === 1 ? "ubicación nueva" : "ubicaciones nuevas"}</p>}
        </> : <div className="flex flex-wrap items-end gap-4">
          <label className="text-xs text-slate-700">Tipo de ubicación<select disabled={mutation.locked} value={singleKind} onChange={(event) => setSingleKind(event.target.value as WarehouseSheetKind)} className={`${COMPACT_FORM_FIELD} mt-1 block`}>
            {singleKinds.map((kind) => <option key={kind} value={kind}>{SHEET_KIND_LABELS[kind]}</option>)}
          </select></label>
          <label className="text-xs text-slate-700">Nombre (opcional)<input aria-label="Nombre de la ubicación" maxLength={160} value={singleName} onChange={(event) => setSingleName(event.target.value)}
            disabled={mutation.locked} placeholder={automatic.rows[0]?.name} className={`${COMPACT_FORM_FIELD} mt-1 block`} /></label>
        </div>}
        {automatic.error ? <p role="alert" className="text-xs text-red-800">{automatic.error}</p>
          : automatic.rows.length > 0 && <p className="text-xs text-slate-600">{automatic.firstLabel
            ? <>Etiqueta prevista{automatic.firstLabel !== automatic.lastLabel ? " del primer y último destino" : ""} · <code>{automatic.firstLabel}</code>{automatic.lastLabel && automatic.firstLabel !== automatic.lastLabel && <> → <code>{automatic.lastLabel}</code></>}</>
            : "La etiqueta de esta rama se confirmará al guardar."}</p>}
      </section>}
    <footer className="flex flex-wrap items-center justify-end gap-2">
      {mutation.error && <p role="alert" className="mr-auto text-xs text-red-800">{mutation.error}</p>}
      {mutation.conflict
        ? <button type="button" className={WAREHOUSE_BUTTON} onClick={() => { onClose(); onRefresh(); }}><RefreshCw aria-hidden="true" className="h-4 w-4" />Actualizar listado</button>
        : <button type="submit" disabled={mutation.saving || !mutation.uncertain && !canSave} className={WAREHOUSE_PRIMARY_BUTTON}><Save aria-hidden="true" className="h-4 w-4" />{mutation.saving ? "Guardando…" : mutation.uncertain ? "Reintentar guardado" : byQuantity ? "Guardar ubicaciones" : "Guardar ubicación"}</button>}
    </footer>
  </form>;
}
