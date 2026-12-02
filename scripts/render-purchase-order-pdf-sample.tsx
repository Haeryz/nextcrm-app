import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { renderMektekPurchaseOrderPdf } from "@/actions/mektek/logistics-purchase-order-pdf";

async function main() {
  const outputDirectory = path.join(process.cwd(), "output", "pdf");
  const outputPath = path.join(outputDirectory, "purchase-order-sample.pdf");

  await mkdir(outputDirectory, { recursive: true });
  const pdf = await renderMektekPurchaseOrderPdf({
    poNumber: "MTL1208262",
    supplierName: "PT TANGGUH TEKNIK INDONESIA",
    projectName: "MTL",
    userName: "MTL",
    inputDate: new Date("2026-08-12T00:00:00.000Z"),
    dueDate: new Date("2026-08-12T00:00:00.000Z"),
    poType: "Manual",
    notes: null,
    items: [
      {
        position: 1,
        partName: "COND SANY 430",
        partNumber: null,
        orderedQuantity: 1,
        unitPrice: 700_000,
        note: null,
      },
      {
        position: 2,
        partName: "FILTER HIDROLIK SANY 430",
        partNumber: "FL-HD-0430",
        orderedQuantity: 3,
        unitPrice: 455_500,
        note: "Sample remark untuk cek layout",
      },
    ],
  });
  await writeFile(outputPath, Buffer.from(pdf));
  process.stdout.write(outputPath);
}

void main();
