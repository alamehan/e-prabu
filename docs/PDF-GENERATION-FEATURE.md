# 📄 RAB PDF Generation Feature

## 🎯 **Overview**

Professional PDF report generation for RAB (Rencana Anggaran Biaya) using `@react-pdf/renderer`.

---

## ✅ **Implementation Summary**

### **Files Created/Modified:**

#### **1. New Files:**
- `src/components/pdf/rab-pdf.tsx` - PDF template component and generation logic

#### **2. Modified Files:**
- `src/app/dashboard/staf/projects/[id]/page.tsx` - Added Print button for Staf
- `src/components/project/project-review-modal.tsx` - Added Print button for Atasan

---

## 🏗️ **PDF Structure**

### **Header Section:**
- **System Name:** e-PRABU (blue, bold, 20pt)
- **Subtitle:** Sistem Perencanaan Anggaran Biaya
- **Title:** RENCANA ANGGARAN BIAYA (RAB) (centered, 16pt)

### **Project Information Box:**
```
Nama Proyek  : [Project Name]
Lokasi       : [Location]
Instansi     : [Institution]
Unit/Satker  : [Unit Satker]
Status       : [DRAFT/MENUNGGU APPROVAL/PROYEK AKTIF/SELESAI]
```

### **RAB Table (Grouped by Kategori):**

**Columns:**
| No | Uraian Pekerjaan | Satuan | Harga Satuan | Volume | Jumlah Harga |
|----|------------------|--------|--------------|--------|--------------|
| 1  | ...              | ...    | Rp XXX       | XX.XX  | Rp XXX       |

**Features:**
- ✅ Grouped by `kategori_rab`
- ✅ Alternating row colors (white/light gray)
- ✅ Right-aligned numbers
- ✅ Currency formatting (Rupiah)
- ✅ Volume with 2 decimal places

### **Totals Section:**
```
Subtotal:      Rp XXX
PPN (XX%):     Rp XXX
─────────────────────
Grand Total:   Rp XXX (green, bold)
```

### **Signature Section:**

**Left:**
```
Dibuat Oleh
___________________
[Staf Name]
[Submitted Date]
```

**Right (if approved):**
```
Disetujui Oleh
___________________
[Atasan Name]
[Approved Date]
```

### **Footer:**
```
Dokumen ini digenerate dari e-PRABU pada [Date Time] WIB
```

### **Watermark:**
- **DRAFT** - For projects in DRAFT status (light gray, 45° rotation)
- **PENDING** - For projects in MENUNGGU_APPROVAL status
- **APPROVED** - For PROYEK_AKTIF or PROYEK_SELESAI status

---

## 🎨 **Styling Details**

### **Colors:**
- **Primary Blue:** `#2563eb` (header border, grand total border)
- **Success Green:** `#16a34a` (grand total value)
- **Background Gray:** `#f8fafc` (info box, alternating rows)
- **Border Gray:** `#e2e8f0` (table borders)
- **Text Gray:** `#64748b` (footer, dates)
- **Table Header:** `#334155` (dark slate, white text)

### **Fonts:**
- **Regular:** Helvetica (10pt)
- **Bold:** Helvetica-Bold (headers, totals, names)
- **Sizes:**
  - System name: 20pt
  - Title: 16pt
  - Grand total: 12pt
  - Table content: 9pt
  - Footer: 8pt

---

## 🔧 **Usage**

### **For Staf (Project Detail Page):**

```tsx
// Location: src/app/dashboard/staf/projects/[id]/page.tsx

// Print button appears in header (only for non-Draft projects)
{!isDraft && (
  <Button variant="outline" onClick={handlePrintRAB}>
    <Printer className="h-4 w-4 mr-2" />
    Print RAB
  </Button>
)}
```

**Visibility:**
- ❌ Hidden when status = DRAFT
- ✅ Visible when status = MENUNGGU_APPROVAL, PROYEK_AKTIF, PROYEK_SELESAI

### **For Atasan (Review Modal):**

```tsx
// Location: src/components/project/project-review-modal.tsx

// Print button appears in footer (always visible in modal)
<Button variant="outline" onClick={handlePrintRAB}>
  <Printer className="h-4 w-4 mr-2" />
  Print RAB
</Button>
```

**Visibility:**
- ✅ Always visible when modal is open

---

## 📝 **File Naming Convention**

```
RAB_[SanitizedProjectName]_[YYYYMMDD].pdf
```

**Example:**
```
RAB_Pembangunan_Gedung_Kantor_20251103.pdf
```

**Sanitization Rules:**
- Replace non-alphanumeric characters with `_`
- Replace multiple underscores with single `_`
- Limit to 50 characters

---

## 🧪 **Testing Guide**

### **Test Case 1: Generate PDF for Submitted Project**

1. **Login as Staf**
2. Create and submit a project
3. Go to project detail page
4. Click **"Print RAB"** button

**Expected:**
- ✅ Toast: "Generating PDF..."
- ✅ Button disabled during generation
- ✅ PDF downloads automatically
- ✅ Toast: "PDF berhasil diunduh: RAB_XXX.pdf"
- ✅ Filename format correct

### **Test Case 2: Verify PDF Content**

Open the downloaded PDF and verify:

**Header:**
- ✅ e-PRABU logo/name visible
- ✅ Title: "RENCANA ANGGARAN BIAYA (RAB)"
- ✅ Project info box complete

**RAB Table:**
- ✅ Items grouped by kategori
- ✅ All columns aligned correctly
- ✅ Numbers formatted as Rupiah
- ✅ Volume shows 2 decimal places
- ✅ Row numbers sequential across categories

**Totals:**
- ✅ Subtotal = sum of all jumlah_biaya
- ✅ PPN = subtotal × ppn_percentage
- ✅ Grand Total = subtotal + PPN
- ✅ Values match web UI

**Signatures:**
- ✅ "Dibuat Oleh" shows staf name
- ✅ Submitted date present
- ✅ "Disetujui Oleh" shows atasan name (if approved)
- ✅ Approved date present (if approved)

**Watermark:**
- ✅ Shows "PENDING" for MENUNGGU_APPROVAL
- ✅ Shows "APPROVED" for PROYEK_AKTIF/SELESAI

### **Test Case 3: Atasan Review Modal**

1. **Login as Atasan**
2. Dashboard → View project detail
3. Click **"Print RAB"** button in modal footer

**Expected:**
- ✅ PDF generates successfully
- ✅ Same content as staf's PDF
- ✅ Modal remains open after download

### **Test Case 4: Draft Projects**

1. **Login as Staf**
2. Create project (status: DRAFT)
3. Go to project detail page

**Expected:**
- ❌ Print button NOT visible
- ✅ Only appears after submit

### **Test Case 5: Multiple Categories**

1. Create project with RAB items in different categories:
   - Pekerjaan Persiapan
   - Pekerjaan Struktur
   - Pekerjaan Arsitektur
2. Generate PDF

**Expected:**
- ✅ Each category has its own section
- ✅ Category headers styled correctly
- ✅ Item numbers continue across categories
- ✅ All items included

### **Test Case 6: Large Projects (Pagination)**

1. Create project with 50+ RAB items
2. Generate PDF

**Expected:**
- ✅ Content wraps to multiple pages
- ✅ Footer appears on each page
- ✅ No content cutoff

### **Test Case 7: Error Handling**

**Simulate errors:**
```tsx
// Temporarily break PDF generation to test error handling
```

**Expected:**
- ✅ Toast: "Gagal generate PDF: [error message]"
- ✅ Button re-enabled
- ✅ No download occurs

---

## 🐛 **Common Issues & Solutions**

### **Issue 1: PDF not downloading**

**Possible Causes:**
- Browser blocking popups
- Insufficient memory

**Solution:**
- Allow popups for localhost
- Clear browser cache
- Check browser console for errors

### **Issue 2: Numbers not formatted correctly**

**Possible Causes:**
- Decimal values not converted properly
- Type mismatch (Decimal vs number)

**Solution:**
- Use `toNumber()` helper function
- Verify formatRupiah() receives numbers

### **Issue 3: Missing data in PDF**

**Possible Causes:**
- Project data incomplete
- Query not including all relations

**Solution:**
- Verify `project.getById` includes:
  - `rab_items`
  - `owner`
  - `approved_by`

### **Issue 4: Signature dates not showing**

**Possible Causes:**
- `submitted_at` or `approved_at` is null

**Solution:**
- Conditional rendering:
```tsx
{submittedDate && <Text>{submittedDate}</Text>}
```

---

## 🚀 **Future Enhancements**

### **Potential Features:**

1. **Add Company Logo**
   - Upload logo via settings
   - Display in PDF header

2. **Customizable Watermark**
   - Choose watermark text
   - Toggle watermark visibility

3. **PDF Preview**
   - Show preview before download
   - Allow editing before generate

4. **Email PDF**
   - Send PDF directly via email
   - Attach to notification

5. **Multiple Formats**
   - Export to Excel
   - Export to CSV

6. **Digital Signature**
   - Add electronic signature
   - QR code for verification

7. **Custom Templates**
   - Multiple PDF templates
   - User-selectable layout

8. **Batch Export**
   - Export multiple projects at once
   - Zip file download

---

## 📊 **Performance Metrics**

### **Expected Performance:**

| Items | Generation Time |
|-------|-----------------|
| 1-10  | < 1 second      |
| 11-50 | 1-2 seconds     |
| 51-100| 2-4 seconds     |
| 100+  | 4-6 seconds     |

### **Optimization Tips:**

1. **Minimize re-renders**
   - Memoize calculations
   - Use `useMemo` for heavy operations

2. **Reduce PDF size**
   - Compress images
   - Optimize fonts

3. **Lazy loading**
   - Load PDF library only when needed
   - Dynamic import

---

## 🔒 **Security Considerations**

1. **Filename Sanitization**
   - ✅ Remove special characters
   - ✅ Prevent path traversal
   - ✅ Limit filename length

2. **Data Validation**
   - ✅ Verify project ownership
   - ✅ Check permissions
   - ✅ Validate number formats

3. **Client-side Generation**
   - ✅ No server storage
   - ✅ Direct download
   - ✅ No temporary files

---

## 📞 **Support**

If you encounter issues:
1. Check browser console for errors
2. Verify project data is complete
3. Test with different browsers
4. Check network tab for failed requests

---

**Feature Status:** ✅ READY FOR TESTING

**Last Updated:** November 3, 2025
