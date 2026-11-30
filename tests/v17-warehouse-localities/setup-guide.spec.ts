import { expect, test } from "@playwright/test";
import { sheetSession } from "./fixtures";

test("la guía permite consultar el PDF y configurar ubicaciones sin perder la hoja", async ({ page, request }) => {
  const fixture = await sheetSession(page, { sheets: [] });
  await page.goto("/warehouses/spaces");
  const trigger = page.getByRole("button", { name: /^Guía de almacenes$/i });
  const close = page.getByRole("button", { name: "Cerrar guía", exact: true });
  const guide = page.getByRole("complementary").filter({ has: close });

  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await expect(guide.getByRole("heading", { name: "Crear el almacén y sus ubicaciones" })).toBeVisible();
  const pdf = guide.getByRole("link", { name: "Abrir guía en PDF" });
  await expect(pdf).toHaveAttribute("href", /\/guias\/almacenes-espacios-y-ubicaciones\.pdf$/);
  const response = await request.get((await pdf.getAttribute("href"))!);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.getByRole("button", { name: "Nuevo almacén", exact: true }).click();
  const name = page.getByLabel("Nombre del almacén", { exact: true });
  await name.fill("Guardamuebles de prueba");
  const viewportWidth = page.viewportSize()?.width;
  if (viewportWidth && viewportWidth >= 1280) {
    const sheetBounds = await page.getByTestId("warehouse-sheet").boundingBox();
    const guideBounds = await guide.boundingBox();
    expect(guideBounds!.x).toBeGreaterThanOrEqual(sheetBounds!.x + sheetBounds!.width - 1);
  }
  await page.getByLabel("Identificador de estantería", { exact: true }).fill("AA");
  const level = page.getByLabel("Identificador de nivel", { exact: true });
  await level.fill("02");
  await guide.getByLabel("Tema de ayuda").selectOption({ label: "Ubicaciones por cantidades" });
  await expect(name).toHaveValue("Guardamuebles de prueba");
  await expect(level).toHaveValue("02");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Agregar recorrido a la hoja" }).click();
  await close.click();
  await expect(guide).toHaveCount(0);
  await trigger.click();
  await expect(name).toHaveValue("Guardamuebles de prueba");
  expect(fixture.commands).toHaveLength(0);

  await page.getByRole("button", { name: "Guardar hoja", exact: true }).click();
  await expect(page.getByText(/^Guardado: Guardamuebles de prueba/)).toBeVisible();
  expect(fixture.commands).toHaveLength(1);
  const saved = fixture.getSheets()[0];
  expect(saved.locations.at(-1)?.address?.displayLabel).toBe("S1-ALM1-000-00-AA-02-0");
  expect(fixture.unexpected).toEqual([]);
  expect(fixture.browserErrors).toEqual([]);
});

test("la guía de usos se puede consultar con un acceso de solo lectura", async ({ page }) => {
  const fixture = await sheetSession(page, { permissions: ["inventory:stock:view"] });
  await page.goto("/warehouses/configuration");
  await page.getByRole("button", { name: /^Guía de almacenes$/i }).click();
  await expect(page.getByRole("heading", { name: "Crear un uso de área" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nuevo uso", exact: true })).toHaveCount(0);
  expect(fixture.commands).toHaveLength(0);
  expect(fixture.unexpected).toEqual([]);
  expect(fixture.browserErrors).toEqual([]);
});
