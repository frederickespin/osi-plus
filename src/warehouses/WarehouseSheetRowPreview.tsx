import { canPlaceWarehouseAddressKind } from "../../shared/warehouseSheetAddress.js";
import { LOCATION_KIND_LABELS } from "./locationTree";
import { existingParentKey, newParentKey, type SheetDraft } from "./sheetDraft";

type Props = Readonly<{
  draft: SheetDraft;
  rowIndex: number;
  label: string | null;
  localityChanged: boolean;
}>;

export default function WarehouseSheetRowPreview({ draft, rowIndex, label, localityChanged }: Props) {
  const row = draft.rows[rowIndex];
  const byKey = new Map(draft.rows.map((item) => [item.existing ? existingParentKey(item.existing.locationRef) : newParentKey(item.rowId), item]));
  const branch = [row];
  const seen = new Set([row.rowId]);
  let parentKey = row.parentKey;
  while (parentKey) {
    const parent = byKey.get(parentKey);
    if (!parent || seen.has(parent.rowId)) break;
    seen.add(parent.rowId);
    branch.unshift(parent);
    parentKey = parent.parentKey;
  }
  const knownBranch = !parentKey && !branch.some((item) => item.existing && !item.existing.parentLocationRef);
  const validBranch = knownBranch && (row.existing || canPlaceWarehouseAddressKind(row.kind, ["WAREHOUSE_ROOT", ...branch.slice(0, -1).map((item) => item.kind)]));
  const destination = row.name.trim() || LOCATION_KIND_LABELS[row.kind] || "Ubicación";
  const confirmedCode = row.existing?.code === "—" ? null : row.existing?.code;
  const code = validBranch ? label ?? confirmedCode : null;
  const provisional = !row.existing || (Boolean(label) && localityChanged);

  return <section aria-label="Vista previa de la fila" className="sticky top-0 z-10 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-sky-100 bg-sky-50 px-3 py-2 text-xs">
    <div className="min-w-0">
      <p className="text-[11px] text-slate-600">Recorrido de la fila {rowIndex + 1}</p>
      {knownBranch ? <p className="break-words text-slate-700">
        {[draft.name.trim() || "Almacén principal", ...branch.slice(0, -1).map((item) => item.name.trim() || LOCATION_KIND_LABELS[item.kind] || "Ubicación")].join(" › ")}
        {" › "}<strong className="text-[#003366]">{destination}</strong>
      </p> : <p className="text-amber-800">Revise la ubicación superior de {destination}.</p>}
    </div>
    <div className="min-w-0" aria-live="polite" aria-atomic="true">
      <p className="text-[11px] text-slate-600">{provisional ? "Etiqueta provisional" : label ? "Etiqueta de destino" : "Código de ubicación"}</p>
      {code ? <code className="break-all font-semibold text-[#003366]">{code}</code> :
        <span className="text-slate-700">{validBranch ? "Pendiente de confirmar al guardar" : "Revise el tipo y la ubicación superior"}</span>}
    </div>
  </section>;
}
