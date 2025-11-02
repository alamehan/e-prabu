"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import { format } from "date-fns";
import { id } from "date-fns/locale";

// Define interfaces for type safety
interface RABItem {
  id: string;
  uraian_pekerjaan: string;
  satuan: string;
  harga_satuan: number | { toString(): string };
  volume_total: number | { toString(): string };
  jumlah_biaya: number | { toString(): string };
  kategori_rab: string | null;
}

interface Project {
  id: string;
  name: string;
  location: string;
  institution: string;
  unit_satker: string;
  status: string;
  ppn_percentage: number | { toString(): string } | null;
  jasa_kontraktor_percentage: number | { toString(): string } | null;
  submitted_at: Date | string | null;
  approved_at: Date | string | null;
  owner: {
    full_name: string;
  };
  approved_by?: {
    full_name: string;
  } | null;
  rab_items: RABItem[];
}

// PDF Styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: "Helvetica",
  },
  watermark: {
    position: "absolute",
    top: "40%",
    left: "20%",
    fontSize: 80,
    color: "#f0f0f0",
    opacity: 0.3,
    transform: "rotate(-45deg)",
  },
  header: {
    marginBottom: 20,
    borderBottom: 2,
    borderBottomColor: "#2563eb",
    paddingBottom: 10,
  },
  systemName: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: "#2563eb",
    marginBottom: 5,
  },
  title: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 15,
  },
  projectInfo: {
    marginBottom: 15,
    padding: 10,
    backgroundColor: "#f8fafc",
    borderRadius: 4,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  infoLabel: {
    width: 120,
    fontFamily: "Helvetica-Bold",
  },
  infoValue: {
    flex: 1,
  },
  kategoriHeader: {
    backgroundColor: "#e2e8f0",
    padding: 8,
    marginTop: 10,
    marginBottom: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
  },
  table: {
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#334155",
    color: "white",
    padding: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: 1,
    borderBottomColor: "#e2e8f0",
    padding: 6,
    fontSize: 9,
  },
  tableRowAlt: {
    flexDirection: "row",
    borderBottom: 1,
    borderBottomColor: "#e2e8f0",
    padding: 6,
    backgroundColor: "#f8fafc",
    fontSize: 9,
  },
  col1: { width: "5%", textAlign: "center" },
  col2: { width: "35%", paddingRight: 5 },
  col3: { width: "8%", textAlign: "center" },
  col4: { width: "17%", textAlign: "right" },
  col5: { width: "12%", textAlign: "right" },
  col6: { width: "23%", textAlign: "right", fontFamily: "Helvetica-Bold" },
  totalsSection: {
    marginTop: 20,
    marginLeft: "auto",
    width: "40%",
    padding: 10,
    backgroundColor: "#f8fafc",
    borderRadius: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  totalLabel: {
    fontSize: 10,
  },
  totalValue: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTop: 2,
    borderTopColor: "#2563eb",
    paddingTop: 8,
    marginTop: 5,
  },
  grandTotalLabel: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
  },
  grandTotalValue: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#16a34a",
  },
  signatureSection: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureBox: {
    width: "40%",
    textAlign: "center",
  },
  signatureLabel: {
    fontFamily: "Helvetica-Bold",
    marginBottom: 50,
  },
  signatureName: {
    borderTop: 1,
    borderTopColor: "#000",
    paddingTop: 5,
    fontFamily: "Helvetica-Bold",
  },
  signatureDate: {
    fontSize: 9,
    color: "#64748b",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: "center",
    fontSize: 8,
    color: "#64748b",
    borderTop: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 10,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
  },
  badgeDraft: {
    backgroundColor: "#e2e8f0",
    color: "#475569",
  },
  badgeApproved: {
    backgroundColor: "#dcfce7",
    color: "#166534",
  },
});

// Helper function to format numbers as Rupiah
const formatRupiah = (amount: number | { toString(): string }): string => {
  const num = typeof amount === "number" ? amount : parseFloat(amount.toString());
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

// Helper to normalize Decimal to number
const toNumber = (value: number | { toString(): string } | null | undefined): number => {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : parseFloat(value.toString());
};

// RAB PDF Document Component
export const RABDocument = ({ project }: { project: Project }) => {
  // Group RAB items by kategori
  const rabByKategori = project.rab_items.reduce((acc, item) => {
    const kategori = item.kategori_rab || "Lainnya";
    if (!acc[kategori]) acc[kategori] = [];
    acc[kategori].push(item);
    return acc;
  }, {} as Record<string, RABItem[]>);

  // Calculate totals
  const subtotal = project.rab_items.reduce((sum, item) => {
    return sum + toNumber(item.jumlah_biaya);
  }, 0);

  const ppnPercentage = toNumber(project.ppn_percentage) || 11;
  const ppn = subtotal * (ppnPercentage / 100);
  const grandTotal = subtotal + ppn;

  // Watermark text
  const watermarkText = project.status === "DRAFT" ? "DRAFT" : 
                        project.status === "PROYEK_AKTIF" || project.status === "PROYEK_SELESAI" ? "APPROVED" : 
                        "PENDING";

  // Format dates
  const submittedDate = project.submitted_at 
    ? format(new Date(project.submitted_at), "dd MMMM yyyy", { locale: id })
    : null;
  const approvedDate = project.approved_at 
    ? format(new Date(project.approved_at), "dd MMMM yyyy", { locale: id })
    : null;

  let itemNumber = 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Watermark */}
        <Text style={styles.watermark}>{watermarkText}</Text>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.systemName}>e-PRABU</Text>
          <Text style={{ fontSize: 9, color: "#64748b" }}>
            Sistem Perencanaan Anggaran Biaya
          </Text>
        </View>

        <Text style={styles.title}>RENCANA ANGGARAN BIAYA (RAB)</Text>

        {/* Project Information */}
        <View style={styles.projectInfo}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nama Proyek</Text>
            <Text style={styles.infoValue}>: {project.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Lokasi</Text>
            <Text style={styles.infoValue}>: {project.location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Instansi</Text>
            <Text style={styles.infoValue}>: {project.institution}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Unit/Satker</Text>
            <Text style={styles.infoValue}>: {project.unit_satker}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <Text style={styles.infoValue}>: {project.status === "DRAFT" ? "DRAFT" : 
                       project.status === "MENUNGGU_APPROVAL" ? "MENUNGGU APPROVAL" :
                       project.status === "PROYEK_AKTIF" ? "PROYEK AKTIF" : "SELESAI"}</Text>
          </View>
        </View>

        {/* RAB Table */}
        {Object.entries(rabByKategori).map(([kategori, items]) => (
          <View key={kategori} wrap={false}>
            <Text style={styles.kategoriHeader}>{kategori}</Text>
            
            <View style={styles.table}>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={styles.col1}>No</Text>
                <Text style={styles.col2}>Uraian Pekerjaan</Text>
                <Text style={styles.col3}>Satuan</Text>
                <Text style={styles.col4}>Harga Satuan</Text>
                <Text style={styles.col5}>Volume</Text>
                <Text style={styles.col6}>Jumlah Harga</Text>
              </View>

              {/* Table Rows */}
              {items.map((item, index) => {
                itemNumber++;
                const isEven = index % 2 === 0;
                return (
                  <View key={item.id} style={isEven ? styles.tableRow : styles.tableRowAlt}>
                    <Text style={styles.col1}>{itemNumber}</Text>
                    <Text style={styles.col2}>{item.uraian_pekerjaan}</Text>
                    <Text style={styles.col3}>{item.satuan}</Text>
                    <Text style={styles.col4}>{formatRupiah(item.harga_satuan)}</Text>
                    <Text style={styles.col5}>{toNumber(item.volume_total).toFixed(2)}</Text>
                    <Text style={styles.col6}>{formatRupiah(item.jumlah_biaya)}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        {/* Totals Section */}
        <View style={styles.totalsSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>{formatRupiah(subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>PPN ({ppnPercentage}%):</Text>
            <Text style={styles.totalValue}>{formatRupiah(ppn)}</Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Grand Total:</Text>
            <Text style={styles.grandTotalValue}>{formatRupiah(grandTotal)}</Text>
          </View>
        </View>

        {/* Signature Section */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBox}>
            <Text style={styles.signatureLabel}>Dibuat Oleh</Text>
            <Text style={styles.signatureName}>{project.owner.full_name}</Text>
            {submittedDate && (
              <Text style={styles.signatureDate}>{submittedDate}</Text>
            )}
          </View>

          {project.approved_by && (
            <View style={styles.signatureBox}>
              <Text style={styles.signatureLabel}>Disetujui Oleh</Text>
              <Text style={styles.signatureName}>{project.approved_by.full_name}</Text>
              {approvedDate && (
                <Text style={styles.signatureDate}>{approvedDate}</Text>
              )}
            </View>
          )}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Dokumen ini digenerate dari e-PRABU pada {format(new Date(), "dd MMMM yyyy HH:mm", { locale: id })} WIB
        </Text>
      </Page>
    </Document>
  );
};

// Function to generate and download PDF
export const generateRABPDF = async (project: Project) => {
  try {
    // Sanitize project name for filename
    const sanitizedName = project.name
      .replace(/[^a-z0-9]/gi, "_")
      .replace(/_{2,}/g, "_")
      .substring(0, 50);
    
    const dateStr = format(new Date(), "yyyyMMdd");
    const filename = `RAB_${sanitizedName}_${dateStr}.pdf`;

    // Generate PDF blob
    const blob = await pdf(<RABDocument project={project} />).toBlob();

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up
    URL.revokeObjectURL(url);

    return { success: true, filename };
  } catch (error) {
    console.error("Error generating PDF:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
};
