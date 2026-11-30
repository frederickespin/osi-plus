import { useMemo, useState } from "react";
import { ArrowLeft, RefreshCw, Save } from "lucide-react";
import { COMPACT_FORM_FIELD } from "@/components/ui/compact-form";
import { isWarehouseLocalityNumber } from "../../shared/warehouseLocalityAddress.js";
import type { WarehouseApi } from "./api";
import { WAREHOUSE_BUTTON, WAREHOUSE_PRIMARY_BUTTON } from "./configurationUi";
import type { PendingWarehouseDraft } from "./pendingDraft";
import { planWarehouseRoute, warehouseRouteOrigin } from "./routeDraft";
import { warehouseSheetChange, type SheetDraft } from "./sheetDraft";
import type { WarehouseSheet, WarehouseSheetSaved } from "./sheetTypes";
import { useWarehouseMutation } from "./useWarehouseMutation";
import WarehouseRouteBuilder from "./WarehouseRouteBuilder";

type Props = Readonly<{
  sheet: WarehouseSheet; parentRef: string; api: WarehouseApi; membershipRef: string; localitiesEnabled: boolean;
  onPending(draft: PendingWarehouseDraft | null): void; onSaved(saved: WarehouseSheetSaved): void;
  onUnauthorized(): void; onClose(): void; onRefresh(): void;
}>;

export default function WarehouseLocationRouteEditor({ sheet, parentRef, api, membershipRef, localitiesEnabled, onPending, onSaved, onUnauthorized, onClose, onRefresh }: Props) {
  const origin = useMemo(() => warehouseRouteOrigin(sheet, parentRef, localitiesEnabled), [sheet, parentRef, localitiesEnabled]);
  const [route, setRoute] = useState(origin.route);
  const [localityNumber, setLocalityNumber] = useState(sheet.localityNumber ?? null);
  const draft = useMemo<SheetDraft>(() => ({
    name: sheet.name, managerMembershipRef: sheet.manager?.membershipRef ?? "", rootAreaUseRef: sheet.rootAreaUseRef ?? "", rows: [],
    ...(localitiesEnabled && localityNumber !== (sheet.localityNumber ?? null) ? { localityNumber } : {}),
  }), [sheet, localityNumber, localitiesEnabled]);
  const plan = useMemo(() => planWarehouseRoute(route, draft, sheet, undefined, { localitiesEnabled, origin }), [route, draft, sheet, localitiesEnabled, origin]);
  const mutation = useWarehouseMutation({ api, membershipRef, onPending, onUnauthorized, onSaved: (saved) => { if ("warehouse" in saved) onSaved(saved); } });
  const canSave = plan.valid && plan.newCount > 0;
  const submit = () => {
    if (mutation.saving || mutation.conflict || !mutation.uncertain && !canSave) return;
    void mutation.submit(warehouseSheetChange({ ...draft, rows: plan.rows }, sheet));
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
    <WarehouseRouteBuilder route={route} plan={plan} warehouseName={sheet.name} disabled={mutation.locked} provisionalWarehouse={!sheet.warehouseNumber}
      localitiesEnabled={localitiesEnabled} localityNumber={localityNumber} origin={origin} onChange={setRoute} />
    <footer className="flex flex-wrap items-center justify-end gap-2">
      {mutation.error && <p role="alert" className="mr-auto text-xs text-red-800">{mutation.error}</p>}
      {mutation.conflict
        ? <button type="button" className={WAREHOUSE_BUTTON} onClick={() => { onClose(); onRefresh(); }}><RefreshCw aria-hidden="true" className="h-4 w-4" />Actualizar listado</button>
        : <button type="submit" disabled={mutation.saving || !mutation.uncertain && !canSave} className={WAREHOUSE_PRIMARY_BUTTON}><Save aria-hidden="true" className="h-4 w-4" />{mutation.saving ? "Guardando…" : mutation.uncertain ? "Reintentar guardado" : "Guardar recorrido"}</button>}
    </footer>
  </form>;
}
