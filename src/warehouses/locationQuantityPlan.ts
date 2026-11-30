import {
  allocateWarehouseAddressOrdinal, WAREHOUSE_ADDRESS_LIMITS, warehouseAddressIdentifier, warehouseAddressOrdinal, warehouseAddressToken,
} from "../../shared/warehouseSheetAddress.js";
import {
  existingParentKey, generateSheetRows, provisionalSheetLabels, SHEET_KIND_LABELS, SHEET_KINDS, sheetGenerationSummary,
  type SheetDraftRow, type SheetGenerationCounts,
} from "./sheetDraft";
import type { WarehouseRouteOrigin } from "./routeDraft";
import type { WarehouseSheet, WarehouseSheetKind } from "./sheetTypes";

/** Preview the same next-free sibling numbers that the server allocates on save. */
export function planAutomaticLocations(sheet: WarehouseSheet, parentRef: string, origin: WarehouseRouteOrigin, counts: SheetGenerationCounts,
  localitiesEnabled: boolean, localityNumber: number | null) {
  const ancestors = ["WAREHOUSE_ROOT", ...origin.ancestors.map((location) => location.kind)];
  const summary = sheetGenerationSummary(counts, ancestors);
  const parent = sheet.locations.find((location) => location.locationRef === parentRef);
  const inactive = sheet.status !== "ACTIVE" || parent?.status !== "ACTIVE" || origin.ancestors.some((location) => location.status !== "ACTIVE");
  const plan = { ...summary, rows: [] as readonly SheetDraftRow[], firstLabel: null as string | null, lastLabel: null as string | null };
  if (origin.error || inactive) return { ...plan, error: origin.error ?? "La ubicación de partida está inactiva." };
  const firstKind = SHEET_KINDS.find((kind) => counts[kind] > 0);
  if (summary.error || !firstKind) return plan;

  const occupied = new Set<number>();
  for (const sibling of sheet.locations) {
    if (sibling.parentLocationRef !== parentRef || sibling.kind !== firstKind || !sibling.address) continue;
    const identifier = warehouseAddressIdentifier(firstKind, sibling.address);
    // Alphanumeric zones occupy their own identifiers outside the numeric sequence.
    if (firstKind !== "ZONE" || /^\d+$/.test(identifier)) occupied.add(warehouseAddressOrdinal(firstKind, identifier));
  }
  const available = WAREHOUSE_ADDRESS_LIMITS[firstKind] - occupied.size;
  if (counts[firstKind] > available) return { ...plan, error: `Cantidad disponible para ${SHEET_KIND_LABELS[firstKind].toLowerCase()} en esta ubicación: ${available}.` };

  const parentKey = parentRef === sheet.rootLocationRef ? "" : existingParentKey(parentRef);
  const rows = generateSheetRows(parentKey, counts).map((row) => {
    if (row.parentKey !== parentKey) return row;
    const ordinal = allocateWarehouseAddressOrdinal(firstKind, occupied);
    occupied.add(ordinal);
    return { ...row, name: `${SHEET_KIND_LABELS[firstKind]} ${warehouseAddressToken(firstKind, ordinal)}` };
  });
  const labels = provisionalSheetLabels(rows, sheet, { unknownWarehouse: true, localitiesEnabled, localityNumber });
  const destinations = rows.filter((row) => row.kind === rows[rows.length - 1].kind);
  return { ...plan, rows, firstLabel: labels.get(destinations[0].rowId) ?? null, lastLabel: labels.get(destinations[destinations.length - 1].rowId) ?? null };
}

export const QUANTITY_LABELS: Readonly<Record<WarehouseSheetKind, string>> = {
  ZONE: "Zonas", AISLE: "Pasillos", RACK: "Anaqueles", LEVEL: "Bandejas", BIN: "Posiciones",
};
