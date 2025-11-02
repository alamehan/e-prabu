"use client";

import { Card } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import {
  BookOpen,
  Users,
  Workflow,
  Lock,
  Unlock,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle,
  Calculator,
  Lightbulb,
  HelpCircle,
} from "lucide-react";

export default function UserGuidePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 pb-12">
      {/* Hero */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <BookOpen className="h-16 w-16 mx-auto mb-4" />
          <h1 className="text-4xl font-bold mb-2">Panduan e-PRABU</h1>
          <p className="text-xl text-blue-100">Sistem Perencanaan Anggaran Biaya</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
        {/* Introduction */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="h-7 w-7 text-blue-600" />
            <h2 className="text-2xl font-bold">Pendahuluan</h2>
          </div>
          <p className="text-slate-700 leading-relaxed">
            <strong>e-PRABU</strong> adalah sistem manajemen proyek untuk perencanaan dan pengelolaan 
            <strong> Rencana Anggaran Biaya (RAB)</strong> dengan workflow approval terstruktur dan 
            mekanisme freeze untuk menjaga integritas data kontrak.
          </p>
        </Card>

        {/* User Roles */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Users className="h-7 w-7 text-purple-600" />
            <h2 className="text-2xl font-bold">User Roles & Permissions</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-bold text-blue-900 mb-2">👤 Staf</h3>
              <p className="text-sm text-blue-800">Pembuat dan pengelola proyek, submit untuk approval</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h3 className="font-bold text-purple-900 mb-2">👔 Atasan</h3>
              <p className="text-sm text-purple-800">Reviewer, approver, dan admin master data</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="border border-slate-700 px-3 py-2 text-left">Fitur</th>
                  <th className="border border-slate-700 px-3 py-2 text-center">Atasan</th>
                  <th className="border border-slate-700 px-3 py-2 text-center">Staf</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Create Project", false, true],
                  ["Edit Draft Project", false, true],
                  ["Submit Project", false, true],
                  ["Approve/Reject", true, false],
                  ["View All Projects", true, false],
                  ["Print RAB PDF", true, true],
                  ["Edit Settings", true, false],
                  ["Manage Master Data", true, false],
                ].map(([feature, atasan, staf], i) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                    <td className="border px-3 py-2">{feature as string}</td>
                    <td className="border px-3 py-2 text-center">
                      {atasan ? <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" /> : "✗"}
                    </td>
                    <td className="border px-3 py-2 text-center">
                      {staf ? <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" /> : "✗"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Project Lifecycle */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Workflow className="h-7 w-7 text-green-600" />
            <h2 className="text-2xl font-bold">Project Lifecycle</h2>
          </div>

          <div className="bg-slate-100 p-4 rounded-lg mb-4 text-center font-mono text-sm">
            DRAFT → Add RAB → Submit → MENUNGGU_APPROVAL → Approve → PROYEK_AKTIF → Complete → PROYEK_SELESAI
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { status: "DRAFT", color: "slate", icon: FileText, desc: "Project baru, data LIVE" },
              { status: "MENUNGGU_APPROVAL", color: "amber", icon: Clock, desc: "Submitted, data FROZEN" },
              { status: "PROYEK_AKTIF", color: "green", icon: CheckCircle2, desc: "Approved, fill checklist" },
              { status: "PROYEK_SELESAI", color: "blue", icon: CheckCircle2, desc: "Completed, archived" },
            ].map((item) => (
              <div key={item.status} className={`border-l-4 border-${item.color}-400 bg-${item.color}-50 p-3 rounded`}>
                <div className="flex items-center gap-2 mb-1">
                  <item.icon className={`h-4 w-4 text-${item.color}-600`} />
                  <h4 className="font-bold text-sm">{item.status}</h4>
                </div>
                <p className="text-xs text-slate-700">{item.desc}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Freeze Mechanism */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Lock className="h-7 w-7 text-red-600" />
            <h2 className="text-2xl font-bold">Freeze Mechanism 🔒⚡</h2>
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded mb-4">
            <p className="font-semibold text-yellow-900 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Data Integrity Protection
            </p>
            <p className="text-xs text-yellow-800 mt-1">
              Freeze memastikan RAB, PPN, dan Jasa Kontraktor yang sudah di-approve TIDAK BERUBAH meskipun settings diupdate.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="border-2 border-green-300 bg-green-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Unlock className="h-5 w-5 text-green-600" />
                <h3 className="font-bold text-green-900">🟢 LIVE MODE</h3>
              </div>
              <p className="text-xs text-green-800 mb-2">Status: DRAFT</p>
              <ul className="space-y-1 text-xs text-green-900">
                <li>✅ PPN % mengikuti Settings</li>
                <li>✅ RAB items editable</li>
                <li>✅ Can add/delete items</li>
                <li>✅ Prices follow master data</li>
              </ul>
            </div>

            <div className="border-2 border-red-300 bg-red-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Lock className="h-5 w-5 text-red-600" />
                <h3 className="font-bold text-red-900">🔒 FROZEN MODE</h3>
              </div>
              <p className="text-xs text-red-800 mb-2">Status: After Submit</p>
              <ul className="space-y-1 text-xs text-red-900">
                <li>🔒 PPN % frozen (snapshot)</li>
                <li>🔒 RAB items read-only</li>
                <li>🔒 Cannot add/delete</li>
                <li>🔒 Prices locked</li>
              </ul>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="border px-2 py-2 text-left">Aspect</th>
                  <th className="border px-2 py-2 bg-green-700">DRAFT (LIVE)</th>
                  <th className="border px-2 py-2 bg-red-700">After Submit (FROZEN)</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["PPN %", "Follows Settings", "Frozen at submit"],
                  ["Jasa Kontraktor %", "Follows Settings", "Frozen at submit"],
                  ["RAB Items", "Fully editable", "Read-only"],
                  ["Add/Delete", "✅ Allowed", "❌ Not allowed"],
                ].map(([aspect, live, frozen], i) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                    <td className="border px-2 py-2 font-semibold">{aspect}</td>
                    <td className="border px-2 py-2 bg-green-50">{live}</td>
                    <td className="border px-2 py-2 bg-red-50">{frozen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Workflow Steps */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle2 className="h-7 w-7 text-indigo-600" />
            <h2 className="text-2xl font-bold">Complete Workflow</h2>
          </div>

          <div className="space-y-3">
            {[
              { phase: "Phase 1: Creation", by: "Staf", steps: ["Create project (DRAFT)", "Add RAB items", "Edit project info"], color: "blue" },
              { phase: "Phase 2: Submit", by: "System", steps: ["Staf submits", "🔒 Freeze PPN, RAB, prices", "Status → MENUNGGU_APPROVAL"], color: "amber" },
              { phase: "Phase 3: Review", by: "Atasan", steps: ["View project detail", "Review RAB", "Approve or Reject"], color: "purple" },
              { phase: "Phase 4: Execution", by: "Staf", steps: ["Fill checklist (if approved)", "Update progress", "Mark complete"], color: "green" },
            ].map((phase, i) => (
              <div key={i} className={`border-l-4 border-${phase.color}-400 bg-${phase.color}-50 p-4 rounded`}>
                <h3 className="font-bold text-sm mb-2">{phase.phase} ({phase.by})</h3>
                <ul className="space-y-1">
                  {phase.steps.map((step, j) => (
                    <li key={j} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="text-blue-600">•</span> {step}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        {/* RAB Calculations */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Calculator className="h-7 w-7 text-orange-600" />
            <h2 className="text-2xl font-bold">RAB Calculations</h2>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="border px-3 py-2 text-left">Component</th>
                <th className="border px-3 py-2">Formula</th>
                <th className="border px-3 py-2">Example</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Item Cost", "Harga Satuan × Volume", "Rp 100.000 × 10 = Rp 1.000.000"],
                ["Subtotal", "Σ Item Costs", "Rp 10.000.000"],
                ["PPN", "Subtotal × PPN%", "Rp 10.000.000 × 11% = Rp 1.100.000"],
                ["Grand Total", "Subtotal + PPN", "Rp 11.100.000"],
              ].map(([comp, formula, ex], i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  <td className="border px-3 py-2 font-semibold">{comp}</td>
                  <td className="border px-3 py-2 font-mono text-xs">{formula}</td>
                  <td className="border px-3 py-2 text-xs text-green-700 font-semibold">{ex}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Best Practices */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Lightbulb className="h-7 w-7 text-yellow-600" />
            <h2 className="text-2xl font-bold">Best Practices</h2>
          </div>

          <ul className="space-y-2">
            {[
              "Review RAB items sebelum submit (tidak bisa edit setelahnya)",
              "Cek PPN settings sebelum submit (akan di-freeze)",
              "Gunakan master pekerjaan yang sesuai",
              "Isi alasan penolakan dengan jelas (jika reject)",
              "Lengkapi checklist untuk project aktif",
              "Download PDF untuk dokumentasi",
            ].map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                {tip}
              </li>
            ))}
          </ul>
        </Card>

        {/* FAQ */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <HelpCircle className="h-7 w-7 text-pink-600" />
            <h2 className="text-2xl font-bold">FAQ</h2>
          </div>

          <div className="space-y-4">
            {[
              { q: "Kenapa RAB saya tidak bisa diedit?", a: "Project sudah disubmit dan masuk mode FROZEN. Hanya DRAFT yang bisa diedit." },
              { q: "Bagaimana cara mengubah PPN setelah submit?", a: "Tidak bisa. PPN di-freeze saat submit untuk menjaga integritas dokumen. Minta atasan reject jika perlu perubahan." },
              { q: "Apa bedanya LIVE dan FROZEN?", a: "LIVE = mengikuti settings (DRAFT). FROZEN = nilai terkunci (setelah submit)." },
              { q: "Bisa tambah RAB item setelah approval?", a: "Tidak bisa. RAB locked setelah submit. Harus reject dulu untuk edit." },
            ].map((faq, i) => (
              <div key={i} className="border-l-4 border-pink-400 bg-pink-50 p-3 rounded">
                <p className="font-semibold text-sm text-pink-900 mb-1">Q: {faq.q}</p>
                <p className="text-xs text-pink-800">A: {faq.a}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
