import { expect, test } from "@playwright/test";
import { session } from "../v17-warehouses/fixtures";

test("la guía de almacenes se consulta desde el listado de clientes y su recepción activa", async ({ page }) => {
  const seen = await session(page, ["customer-custody:view"]);
  const lot = {
    storageRef: "guide-lot", storageType: "PERSONAL_EFFECTS", lotCode: "CST-GUIA-01",
    status: "RECEIVED", receptionStage: "RECEIVING", intakeSource: "DIRECT_WAREHOUSE",
    receivedAt: "2026-11-10T12:00:00Z", unloadTargetMinutes: 60,
    client: { name: "Cliente de la guía" }, warehouse: { name: "Almacén de prueba" },
    receptionLocation: { locationRef: "recepcion", name: "Recepción", path: "Recepción" },
    items: [], movements: [], vehicleEvidence: [],
  };
  await page.route("**/api/customer-custody/**", (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() !== "GET") return route.fallback();
    if (url.pathname.endsWith("/lots")) return route.fulfill({ json: { ok: true, data: [lot] } });
    if (url.pathname.endsWith("/catalog-items")) {
      const data = url.searchParams.get("view") === "articles" ? { version: 1, articles: [] } : [];
      return route.fulfill({ json: { ok: true, data } });
    }
    return route.fallback();
  });

  await page.goto("/warehouses/customer-custody");
  const list = page.getByTestId("customer-custody-app");
  await expect(list.getByText(lot.lotCode, { exact: true })).toBeVisible();
  const trigger = page.getByRole("button", { name: "Guía de Almacenes", exact: true });
  await trigger.click();
  await expect(page.getByRole("heading", { name: "Registrar los almacenes de una sucursal" })).toBeVisible();
  await page.getByLabel("Tema de ayuda").selectOption({ label: "Ubicaciones del almacén" });
  const topic = page.getByRole("region", { name: "Guía de Ubicaciones del almacén" });
  await expect(topic.getByRole("heading", { name: "Agregar una ubicación dentro del almacén" })).toBeVisible();
  await list.getByRole("button", { name: "Abrir", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Recepción activa", exact: true })).toBeVisible();
  await expect(topic).toBeVisible();
  await page.getByRole("button", { name: "Cerrar guía" }).click();
  await expect(topic).toHaveCount(0);
  await expect(page.getByTestId("customer-custody-reception-screen")).toContainText(lot.lotCode);
  await page.getByRole("button", { name: "Volver a almacenajes" }).click();
  await expect(list.getByText(lot.lotCode, { exact: true })).toBeVisible();
  expect(seen.unexpected).toEqual([]);
});
