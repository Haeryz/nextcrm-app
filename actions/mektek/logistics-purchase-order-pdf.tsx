import "server-only";

import React from "react";
import { resolve } from "node:path";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

export type MektekPurchaseOrderPdfData = {
  poNumber: string;
  supplierName: string;
  projectName: string;
  inputDate: Date;
  dueDate: Date;
  poType: string;
  notes?: string | null;
  items: Array<{
    position: number;
    partName: string;
    partNumber?: string | null;
    orderedQuantity: number;
    unitPrice: number;
    note?: string | null;
  }>;
};

const borderColor = "#202020";

/** PPN Masukan rate used on the Lampiran PO (11% per UU HPP). */
const PPN_RATE = 0.11;

/** Round to 2 decimals so the PO matches the finance-side Decimal(18,2) math. */
const roundMoney = (value: number) => Math.round(value * 100) / 100;

const logoPath = resolve(
  process.cwd(),
  "public/images/logo-pt-mektek-tanjung-lestari.jpg",
);

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 28,
    paddingVertical: 24,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: "#171717",
  },
  companyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: borderColor,
    paddingBottom: 7,
  },
  logo: {
    width: 52,
    height: 38,
    objectFit: "contain",
    marginRight: 10,
  },
  companyRow: { flexDirection: "row", alignItems: "center" },
  companyName: { fontFamily: "Helvetica-Bold", fontSize: 13 },
  companyMeta: { width: 240, lineHeight: 1.35 },
  documentTitle: {
    textAlign: "center",
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    letterSpacing: 0.7,
    marginVertical: 7,
  },
  headerBox: {
    borderWidth: 1,
    borderColor,
    flexDirection: "row",
    minHeight: 112,
  },
  supplierBox: { width: "48%", padding: 8, borderRightWidth: 1, borderColor },
  orderBox: { width: "52%", padding: 8 },
  bold: { fontFamily: "Helvetica-Bold" },
  line: { flexDirection: "row", marginBottom: 4 },
  lineLabel: { width: 75 },
  lineSeparator: { width: 10 },
  lineValue: { flex: 1, fontFamily: "Helvetica-Bold" },
  metaBox: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor,
    padding: 7,
    minHeight: 52,
  },
  table: { borderLeftWidth: 1, borderRightWidth: 1, borderColor },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor },
  tableHeader: { backgroundColor: "#f2f2f2", fontFamily: "Helvetica-Bold" },
  cell: { paddingHorizontal: 4, paddingVertical: 6 },
  no: { width: "5%", textAlign: "center" },
  description: { width: "27%" },
  partNumber: { width: "15%" },
  quantity: { width: "6%", textAlign: "right" },
  price: { width: "13%", textAlign: "right" },
  amount: { width: "13%", textAlign: "right" },
  remark: { width: "21%", borderLeftWidth: 1, borderColor },
  subtotalLabel: {
    width: "66%",
    textAlign: "center",
    fontFamily: "Helvetica-Bold",
  },
  subtotalAmount: {
    width: "13%",
    textAlign: "right",
    fontFamily: "Helvetica-Bold",
  },
  totalRow: {
    backgroundColor: "#f2f2f2",
    borderTopWidth: 1.5,
    borderTopColor: borderColor,
  },
  confirmation: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor,
    minHeight: 178,
    padding: 8,
  },
  confirmationText: { fontFamily: "Helvetica-Oblique", lineHeight: 1.35 },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 46,
  },
  signature: { width: "30%", textAlign: "center" },
  signatureName: {
    marginTop: 34,
    paddingBottom: 2,
    fontFamily: "Helvetica-Bold",
  },
  signatureRule: { borderBottomWidth: 1, borderColor },
  signatureRole: { paddingTop: 2, fontFamily: "Helvetica-Bold" },
  footer: {
    position: "absolute",
    bottom: 10,
    left: 28,
    right: 28,
    textAlign: "right",
    fontSize: 6.5,
    color: "#555",
  },
});

const formatDate = (value: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Makassar",
  }).format(value);

const formatMoney = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value);

function InfoLine({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineSeparator}>:</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );
}

function PurchaseOrderDocument({ data }: { data: MektekPurchaseOrderPdfData }) {
  const items = data.items.map((item) => ({
    ...item,
    amount: item.orderedQuantity * item.unitPrice,
  }));
  const subtotal = items.reduce((total, item) => total + item.amount, 0);
  // DPP (Dasar Pengenaan Pajak) equals the taxable goods value before tax;
  // supplier prices on the PO are treated as pre-tax, matching the
  // Payment Faktur autofill (`buildPaymentFakturPurchaseOrderAutofill`).
  const dpp = roundMoney(subtotal);
  const ppn = roundMoney(dpp * PPN_RATE);
  const total = roundMoney(dpp + ppn);

  return (
    <Document title={`Purchase Order ${data.poNumber}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.companyHeader}>
          <View style={styles.companyRow}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image style={styles.logo} src={logoPath} />
            <Text style={styles.companyName}>PT. MEKTEK TANJUNG LESTARI</Text>
          </View>
          <View style={styles.companyMeta}>
            <Text>Alamat : Jl. Jend. A. Yani RT. 01 No. 16 Mabu&apos;un,</Text>
            <Text>Murung Pudak, Tabalong 71571</Text>
            <Text>Telp / Fax : (0526) 2023535</Text>
            <Text>Email : mektek.ac@yahoo.com</Text>
          </View>
        </View>

        <Text style={styles.documentTitle}>PURCHASE ORDER</Text>

        <View style={styles.headerBox}>
          <View style={styles.supplierBox}>
            <Text style={styles.bold}>TO :</Text>
            <Text style={[styles.bold, { marginTop: 7, fontSize: 10 }]}>
              {data.supplierName}
            </Text>
            <Text style={{ marginTop: 14 }}>Project / Site:</Text>
            <Text style={[styles.bold, { marginTop: 3 }]}>
              {data.projectName}
            </Text>
          </View>
          <View style={styles.orderBox}>
            <InfoLine label="PO NO" value={data.poNumber} />
            <InfoLine label="DATE" value={formatDate(data.inputDate)} />
            <InfoLine label="DUE DATE" value={formatDate(data.dueDate)} />
            <InfoLine label="PO TYPE" value={data.poType} />
            <InfoLine label="VALUTA" value="IDR" />
          </View>
        </View>

        <View style={styles.metaBox}>
          <InfoLine label="Product" value="Spare Part / Material" />
          <InfoLine label="Category" value={data.projectName} />
        </View>

        <View style={styles.table}>
          <View style={[styles.row, styles.tableHeader]} fixed>
            <Text style={[styles.cell, styles.no]}>NO</Text>
            <Text style={[styles.cell, styles.description]}>DESCRIPTION</Text>
            <Text style={[styles.cell, styles.partNumber]}>PART NUMBER</Text>
            <Text style={[styles.cell, styles.quantity]}>QTY</Text>
            <Text style={[styles.cell, styles.price]}>HARGA SUPPLIER</Text>
            <Text style={[styles.cell, styles.amount]}>AMOUNT</Text>
            <Text style={[styles.cell, styles.remark]}>REMARK</Text>
          </View>
          {items.map((item) => (
            <View
              key={`${item.position}-${item.partName}`}
              style={styles.row}
              wrap={false}
            >
              <Text style={[styles.cell, styles.no]}>{item.position}</Text>
              <Text style={[styles.cell, styles.description]}>
                {item.partName}
              </Text>
              <Text style={[styles.cell, styles.partNumber]}>
                {item.partNumber || "-"}
              </Text>
              <Text style={[styles.cell, styles.quantity]}>
                {item.orderedQuantity}
              </Text>
              <Text style={[styles.cell, styles.price]}>
                Rp {formatMoney(item.unitPrice)}
              </Text>
              <Text style={[styles.cell, styles.amount]}>
                {formatMoney(item.amount)}
              </Text>
              <Text style={[styles.cell, styles.remark]}>
                {item.note?.trim() || "-"}
              </Text>
            </View>
          ))}
          <View style={styles.row} wrap={false}>
            <Text style={[styles.cell, styles.subtotalLabel]}>DPP</Text>
            <Text style={[styles.cell, styles.subtotalAmount]}>
              Rp {formatMoney(dpp)}
            </Text>
            <Text style={[styles.cell, styles.remark]} />
          </View>
          <View style={styles.row} wrap={false}>
            <Text style={[styles.cell, styles.subtotalLabel]}>PPN 11%</Text>
            <Text style={[styles.cell, styles.subtotalAmount]}>
              Rp {formatMoney(ppn)}
            </Text>
            <Text style={[styles.cell, styles.remark]} />
          </View>
          <View style={[styles.row, styles.totalRow]} wrap={false}>
            <Text style={[styles.cell, styles.subtotalLabel]}>Total</Text>
            <Text style={[styles.cell, styles.subtotalAmount]}>
              Rp {formatMoney(total)}
            </Text>
            <Text style={[styles.cell, styles.remark]} />
          </View>
        </View>

        <View style={styles.confirmation} wrap={false}>
          <Text style={styles.confirmationText}>Supplier confirmation :</Text>
          <Text style={styles.confirmationText}>
            We acknowledge receipt of this purchase order and confirm our
            compliance with details and other terms and conditions.
          </Text>
          <View style={styles.signatureRow}>
            <View style={styles.signature}>
              <Text>SIGNED / NAME / DATE</Text>
              <Text style={styles.signatureName}>Suyadi</Text>
              <Text style={styles.signatureRule} />
              <Text style={styles.signatureRole}>Manager Operasional</Text>
            </View>
            <View style={styles.signature}>
              <Text>APPROVED BY</Text>
              <Text style={styles.signatureName}>Suyatno</Text>
              <Text style={styles.signatureRule} />
              <Text style={styles.signatureRole}>Dept. Logistic</Text>
            </View>
            <View style={styles.signature}>
              <Text>AUTHORIZED PERSON</Text>
              <Text style={styles.signatureName}>{"\u00A0"}</Text>
              <Text style={styles.signatureRule} />
              <Text style={styles.signatureRole}>Adm. Logistic</Text>
            </View>
          </View>
        </View>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Purchase Order ${data.poNumber} · Halaman ${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}

export async function renderMektekPurchaseOrderPdf(
  data: MektekPurchaseOrderPdfData,
): Promise<Uint8Array> {
  const buffer = await renderToBuffer(<PurchaseOrderDocument data={data} />);
  return new Uint8Array(buffer);
}
