import { expect, test, type Page } from "@playwright/test";
import { BIN_REF, POPULATED_SHEET, ROOT_REF, SHEET, USE_REF, ZONE_REF, fulfill, sheetSession } from "./fixtures";

const identifier = (page: Page, label: string) => page.getByLabel(`Identificador de ${label}`, { exact: true });
const save = (page: Page) => page.getByRole("button", { name: "Guardar ubicación", exact: true });
async function openExisting(page: Page) {
  await page.goto("/warehouses/spaces");
  await page.getByRole("button", { name: "Agregar ubicación en Almacén 1", exact: true }).click();
  await expect(page.getByTestId("warehouse-route-builder")).toBeVisible();
}
async function referenceRoute(page: Page) {
  await identifier(page, "zona").fill("TRD"); await identifier(page, "estantería").fill("AA");
  await identifier(page, "estantería").blur();
}
async function restoreLegacyRoute(page: Page, zone: string) {
  await page.goto("/warehouses/spaces");
  const change = { operation: "WAREHOUSE_SHEET_SAVE", warehouseRef: SHEET.warehouseRef,
    expectedWarehouseVersion: SHEET.version, expectedProfileVersion: SHEET.profileVersion,
    expectedRootConfigurationVersion: SHEET.rootConfigurationVersion, name: SHEET.name,
    managerMembershipRef: null, rootAreaUseRef: null, rows: [] };
  await page.evaluate(({ change, zone }) => {
    const membership = "82222222-2222-4222-8222-222222222222";
    sessionStorage.setItem(`osi-plus.warehouses.sheet-working.v1:${membership}`, JSON.stringify({ version: 1, change }));
    const route = { ZONE: { identifier: zone, name: "Zona en borrador" }, AISLE: { identifier: "00", name: "" },
      RACK: { identifier: "AA", name: "" }, LEVEL: { identifier: "0", name: "" }, BIN: { identifier: "0", name: "" } };
    sessionStorage.setItem(`osi-plus.warehouses.route-working.v1:${membership}:${change.warehouseRef}`, JSON.stringify({ version: 1, route }));
  }, { change, zone });
  await page.reload();
}
async function noPageOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  expect(await page.getByTestId("warehouse-route-builder").evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
}

test("reference route is inline, compact and responsive, then saves exactly zone TRD and rack AA", async ({ page }, testInfo) => {
  const fixture = await sheetSession(page); await openExisting(page);
  await expect(page.getByRole("dialog")).toHaveCount(0); await expect(save(page)).toBeDisabled();
  const aisle = identifier(page, "pasillo"); const expectedHeight = (page.viewportSize()?.width ?? 0) < 640 ? "32px" : "28px";
  await aisle.fill("12"); await identifier(page, "estantería").click(); await aisle.click();
  expect(await aisle.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([0, 2]);
  await expect(aisle).toHaveAttribute("type", "text"); await expect(aisle).toHaveAttribute("inputmode", "numeric");
  await expect(aisle).toHaveCSS("height", expectedHeight); await expect(aisle).toHaveCSS("width", "80px");
  await aisle.press("ArrowUp"); await aisle.press("ArrowDown"); await expect(aisle).toHaveValue("12");
  await aisle.fill("00"); await referenceRoute(page);
  const preview = page.getByTestId("warehouse-route-preview");
  await expect(preview).toContainText("2 nuevas · 1 existente");
  await expect(page.getByTestId("warehouse-route-label")).toHaveText("ALM-01-TRD-00-AA-0-0");
  const parts = preview.getByLabel("Partes de la nomenclatura");
  await expect(parts.locator("[data-segment=warehouse] dd")).toHaveText("ALM-01");
  await expect(parts.locator("[data-segment=locality]")).toHaveCount(0);
  await expect(parts.locator("[data-segment=LEVEL] dd")).toContainText("0");
  await expect(page.getByTestId("warehouse-route-step")).toHaveCount(3);
  await expect(page.getByTestId("warehouse-sheet-row")).toHaveCount(0); expect(fixture.commands).toHaveLength(0);
  await noPageOverflow(page);
  if (testInfo.project.name === "chromium-desktop") {
    const viewport = page.viewportSize()!; await page.setViewportSize({ width: 1024, height: 768 }); await noPageOverflow(page); await page.setViewportSize(viewport);
  }
  await page.screenshot({ path: testInfo.outputPath("ruta-individual.png"), fullPage: true, animations: "disabled" });
  await save(page).click(); await expect(page.getByText(/^Guardado: Almacén 1/)).toBeVisible();
  expect(fixture.commands).toHaveLength(1);
  const rows = fixture.commands[0].rows as { kind: string; identifier?: string; rowId: string; parentRowId: string | null; parentLocationRef: string | null }[];
  expect(rows).toMatchObject([{ kind: "ZONE", identifier: "TRD", parentRowId: null, parentLocationRef: null }, { kind: "RACK", identifier: "AA", parentLocationRef: null }]);
  expect(rows[1].parentRowId).toBe(rows[0].rowId); expect(rows).toHaveLength(2);
  expect(fixture.getSheets()[0].locations).toHaveLength(3);
  expect(fixture.getSheets()[0].locations.at(-1)?.address?.label).toBe("ALM-01-TRD-00-AA-0-0");
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter((key) => key.includes("route-working")))).toEqual([]);
  expect(fixture.unexpected).toEqual([]); expect(fixture.browserErrors).toEqual([]);
});

test("a fully existing route cannot be created again or used to overwrite its name or usage", async ({ page }) => {
  const fixture = await sheetSession(page, { sheets: [POPULATED_SHEET] }); await openExisting(page); await referenceRoute(page);
  await expect(page.getByTestId("warehouse-route-preview")).toContainText("0 nuevas · 3 existentes");
  await expect(save(page)).toBeDisabled();
  await page.getByLabel("Nombre de zona", { exact: true }).fill("Nombre incompatible");
  await expect(page.getByText(/Ya existe como «Zona TRD»/)).toBeVisible(); await expect(save(page)).toBeDisabled();
  await expect(page.getByTestId("warehouse-route-label")).toHaveText("Revise el campo de zona");
  await expect(page.getByLabel("Partes de la nomenclatura")).toHaveCount(0);
  expect(fixture.commands).toHaveLength(0); expect(fixture.getSheets()[0]).toEqual(POPULATED_SHEET); expect(fixture.unexpected).toEqual([]);
});

test("mixed branches reuse the saved zone but keep direct rack AA separate from aisle01 rack AA", async ({ page }) => {
  const fixture = await sheetSession(page); await openExisting(page); await referenceRoute(page); await save(page).click();
  await expect(page.getByText(/^Guardado:/)).toBeVisible();
  await openExisting(page); await referenceRoute(page);
  await identifier(page, "pasillo").fill("1"); await identifier(page, "nivel").fill("2"); await identifier(page, "posición").fill("4"); await identifier(page, "posición").blur();
  await expect(identifier(page, "pasillo")).toHaveValue("01");
  await expect(page.getByTestId("warehouse-route-preview")).toContainText("4 nuevas · 2 existentes");
  await expect(page.getByTestId("warehouse-route-label")).toHaveText("ALM-01-TRD-01-AA-2-4");
  await save(page).click(); await expect(page.getByTestId("warehouse-space-row")).toHaveCount(7);
  expect(fixture.commands).toHaveLength(2);
  expect(fixture.commands[1].rows as unknown[]).toHaveLength(4);
  const locations = fixture.getSheets()[0].locations; const racks = locations.filter((row) => row.kind === "RACK");
  expect(racks).toHaveLength(2); expect(racks.map((row) => row.address?.label).sort()).toEqual(["ALM-01-TRD-00-AA-0-0", "ALM-01-TRD-01-AA-0-0"]);
  expect(new Set(racks.map((row) => row.parentLocationRef)).size).toBe(2); expect(fixture.unexpected).toEqual([]);
});

test("fixed formats reject wrong characters and preserve valid alphanumeric zones and numeric padding", async ({ page }) => {
  const fixture = await sheetSession(page); await openExisting(page);
  const reset = page.getByRole("button", { name: "Limpiar recorrido", exact: true });
  for (const [label, value] of [["zona", "TR"], ["zona", "A_1"], ["pasillo", "ZZ"], ["estantería", "A1"], ["nivel", "X"], ["posición", "5"]]) {
    await reset.click(); await identifier(page, label).fill(value); await identifier(page, label).blur();
    await expect(identifier(page, label)).toHaveAttribute("aria-invalid", "true"); await expect(save(page)).toBeDisabled();
  }
  await reset.click(); await identifier(page, "nivel").fill("1"); await expect(page.getByText("Un nivel necesita una estantería en este recorrido.", { exact: true })).toBeVisible(); await expect(save(page)).toBeDisabled();
  for (const zone of ["A01", "00A", "TRD"]) {
    await reset.click(); await identifier(page, "zona").fill(zone); await expect(save(page)).toBeEnabled();
    await expect(page.getByTestId("warehouse-route-label")).toHaveText(`ALM-01-${zone}-00-00-0-0`);
  }
  await reset.click(); await identifier(page, "zona").fill("1"); await identifier(page, "pasillo").fill("1"); await identifier(page, "pasillo").blur();
  await expect(identifier(page, "zona")).toHaveValue("001"); await expect(identifier(page, "pasillo")).toHaveValue("01");
  await expect(identifier(page, "zona")).toHaveAttribute("maxlength", "3"); await expect(identifier(page, "pasillo")).toHaveAttribute("maxlength", "2");
  expect(fixture.commands).toHaveLength(0); expect(fixture.unexpected).toEqual([]);
});

test("a preexisting unadded route is recovered without exposing another creation entry", async ({ page }) => {
  const fixture = await sheetSession(page);
  await restoreLegacyRoute(page, "TRD");
  await expect(page.getByTestId("warehouse-sheet-row")).toHaveCount(2);
  await expect(page.getByLabel("Nombre, fila 1", { exact: true })).toHaveValue("Zona en borrador");
  await expect(page.getByRole("button", { name: "Agregar fila", exact: true })).toHaveCount(0);
  expect(fixture.commands).toHaveLength(0);
  await page.getByRole("button", { name: "Guardar hoja", exact: true }).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(3);
  expect(fixture.getSheets()[0].locations.at(-1)?.address?.label).toBe("ALM-01-TRD-00-AA-0-0");
  expect(fixture.browserErrors).toEqual([]); expect(fixture.unexpected).toEqual([]);
});

test("an incomplete route from the previous version can be corrected and recovered exactly once", async ({ page }) => {
  const fixture = await sheetSession(page);
  await restoreLegacyRoute(page, "T");
  await page.getByText("Revisar recorrido anterior", { exact: true }).click();
  const recover = page.getByRole("button", { name: "Recuperar recorrido anterior", exact: true });
  await expect(recover).toBeDisabled();
  await expect(page.getByRole("button", { name: "Guardar hoja", exact: true })).toBeDisabled();
  await identifier(page, "zona").fill("TRD");
  await recover.click();
  await expect(page.getByTestId("warehouse-route-builder")).toHaveCount(0);
  await expect(page.getByTestId("warehouse-sheet-row")).toHaveCount(2);
  await page.reload();
  await expect(page.getByTestId("warehouse-sheet-row")).toHaveCount(2);
  expect(fixture.commands).toHaveLength(0);
  await page.getByRole("button", { name: "Guardar hoja", exact: true }).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(3);
  expect(fixture.commands).toHaveLength(1);
  expect(fixture.commands[0].rows).toMatchObject([{ identifier: "TRD" }, { identifier: "AA" }]);
});

test("unknown warehouse prefix stays provisional until its explicit route is saved", async ({ page }) => {
  const legacy = { ...SHEET, warehouseNumber: null, warehouseLabel: null, profileVersion: 0,
    locations: SHEET.locations.map((location) => ({ ...location, address: null })) };
  const fixture = await sheetSession(page, { sheets: [legacy] });
  await openExisting(page); await referenceRoute(page);
  await expect(page.getByTestId("warehouse-route-label")).toHaveText("ALM-??-TRD-00-AA-0-0");
  await save(page).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(3);
  expect(fixture.getSheets()[0].warehouseNumber).toBe(1);
  expect(fixture.getSheets()[0].locations.at(-1)?.address?.label).toBe("ALM-01-TRD-00-AA-0-0");
  expect(fixture.unexpected).toEqual([]);
});

test("a lost explicit-route receipt stays locked and retries the identical payload through a20D rollout gate", async ({ page }) => {
  const fixture = await sheetSession(page);
  fixture.setPostBehavior(async (route, _raw, confirm) => {
    if (fixture.commands.length === 1) { confirm(); return route.abort("connectionreset"); }
    if (fixture.commands.length === 2) return fulfill(route, "WAREHOUSE_ROUTES_DISABLED", 409);
    return fulfill(route, confirm());
  });
  await openExisting(page); await referenceRoute(page); await save(page).click();
  await expect(page.getByRole("alert")).toContainText("No se pudo confirmar el guardado");
  await expect(identifier(page, "zona")).toBeDisabled();
  await page.reload(); await expect(page.getByRole("button", { name: "Reintentar guardado", exact: true })).toBeVisible();
  await expect(page.getByLabel("Nombre, fila 1", { exact: true })).toBeDisabled(); expect(fixture.commands).toHaveLength(1);
  await page.getByRole("button", { name: "Reintentar guardado", exact: true }).click(); await expect(page.getByRole("alert")).toContainText("El guardado anterior sigue sin confirmar");
  await expect(page.getByLabel("Nombre, fila 1", { exact: true })).toBeDisabled(); await page.reload();
  await expect(page.getByRole("button", { name: "Reintentar guardado", exact: true })).toBeVisible(); expect(fixture.commands).toHaveLength(2);
  await page.getByRole("button", { name: "Reintentar guardado", exact: true }).click(); await expect(page.getByText(/^Guardado: Almacén 1/)).toBeVisible();
  expect(fixture.commands).toHaveLength(3); expect(fixture.commands[1]).toEqual(fixture.commands[0]); expect(fixture.commands[2]).toEqual(fixture.commands[0]);
  expect(fixture.commands[0].rows).toMatchObject([{ identifier: "TRD" }, { identifier: "AA" }]);
  expect(fixture.getSheets()).toHaveLength(1); expect(fixture.getSheets()[0].locations).toHaveLength(3); expect(fixture.unexpected).toEqual([]); expect(fixture.browserErrors).toEqual([]);
});

test("an inactive root blocks new route locations while existing destinations can still be inspected", async ({ page }) => {
  const inactive = { ...POPULATED_SHEET, locations: POPULATED_SHEET.locations.map((row) => row.locationRef === ROOT_REF ? { ...row, status: "INACTIVE" } : row) };
  const fixture = await sheetSession(page, { sheets: [inactive] });
  await page.goto("/warehouses/spaces");
  await expect(page.getByRole("button", { name: "Editar Estantería AA", exact: true })).toBeVisible();
  const add = page.getByRole("button", { name: "Agregar ubicación en Almacén 1", exact: true });
  if (await add.isEnabled()) {
    await add.click(); await referenceRoute(page); await identifier(page, "estantería").fill("AB");
    await expect(save(page)).toBeDisabled();
  }
  expect(fixture.commands).toHaveLength(0);
  expect(fixture.getSheets()[0].locations.find((row) => row.locationRef === BIN_REF)?.address?.rackCode).toBe("AA");
  expect(fixture.getSheets()[0].locations.find((row) => row.locationRef === ZONE_REF)?.areaUseRef).toBe(USE_REF); expect(fixture.unexpected).toEqual([]);
});

test("bulk creation skips occupied identifiers and counts only children of the selected rack", async ({ page }) => {
  const fixture = await sheetSession(page);
  await openExisting(page); await identifier(page, "estantería").fill("AA"); await save(page).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(2);
  await openExisting(page);
  await page.getByRole("button", { name: "Por cantidades", exact: true }).click();
  await page.getByLabel("Cantidad de estantería", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Guardar ubicaciones", exact: true }).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(3);
  const racks = fixture.getSheets()[0].locations.filter((row) => row.kind === "RACK");
  expect(racks.map((row) => row.address?.rackCode).sort()).toEqual(["AA", "AB"]);
  const parent = racks.find((rack) => rack.address?.rackCode === "AB")!;
  await page.getByTestId("warehouse-space-row").filter({ hasText: parent.address!.label }).getByRole("button", { name: /^Agregar ubicación en / }).click();
  await page.getByRole("button", { name: "Por cantidades", exact: true }).click();
  await expect(page.getByLabel("Cantidad de zona")).toHaveCount(0);
  await expect(page.getByLabel("Cantidad de estantería")).toHaveCount(0);
  await page.getByLabel("Cantidad de nivel", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Guardar ubicaciones", exact: true }).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(5);
  await page.reload();
  await expect(page.getByTestId("warehouse-space-row").filter({ hasText: "ALM-01-000-00-AB-2-0" })).toBeVisible();
  expect(fixture.commands[2].rows).toMatchObject([
    { kind: "LEVEL", parentLocationRef: parent.locationRef },
    { kind: "LEVEL", parentLocationRef: parent.locationRef },
  ]);
  expect(fixture.unexpected).toEqual([]); expect(fixture.browserErrors).toEqual([]);
});

test("quantity save can be retried after a lost receipt without registering its locations twice", async ({ page }) => {
  const fixture = await sheetSession(page);
  fixture.setPostBehavior(async (route, _raw, confirm) => {
    const saved = confirm();
    return fixture.commands.length === 1 ? route.abort("connectionreset") : fulfill(route, saved);
  });
  await openExisting(page);
  await page.getByRole("button", { name: "Por cantidades", exact: true }).click();
  await page.getByLabel("Cantidad de estantería", { exact: true }).fill("2");
  await page.getByLabel("Cantidad de nivel", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Guardar ubicaciones", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("No se pudo confirmar el guardado");
  await expect(page.getByRole("button", { name: "Individual", exact: true })).toBeDisabled();
  await expect(page.getByLabel("Cantidad de nivel", { exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Reintentar guardado", exact: true })).toBeVisible();
  expect(fixture.commands).toHaveLength(1);
  await page.getByRole("button", { name: "Reintentar guardado", exact: true }).click();
  await expect(page.getByTestId("warehouse-space-row")).toHaveCount(7);
  await expect(page.getByTestId("warehouse-space-row").filter({ hasText: "ALM-01-000-00-AB-2-0" })).toBeVisible();
  expect(fixture.commands).toHaveLength(2);
  expect(fixture.commands[0].rows).toHaveLength(6);
  expect(fixture.commands[1]).toEqual(fixture.commands[0]);
  expect(fixture.getSheets()[0].locations).toHaveLength(7);
  expect(fixture.unexpected).toEqual([]); expect(fixture.browserErrors).toEqual([]);
});
