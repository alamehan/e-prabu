"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Zap,
  FileText,
  Users,
  BarChart3,
  Shield,
  Clock,
  Sparkles,
  TrendingUp,
  Award,
  Target,
  Rocket,
} from "lucide-react";

export default function LandingPage() {
  const { data: session } = useSession();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-lg border-b border-slate-200 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                e-PRABU
              </span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-slate-600 hover:text-blue-600 transition-colors">Features</a>
              <a href="#how-it-works" className="text-slate-600 hover:text-blue-600 transition-colors">How It Works</a>
              <a href="#benefits" className="text-slate-600 hover:text-blue-600 transition-colors">Benefits</a>
            </div>
            <Link href={session ? "/dashboard" : "/login"}>
              <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                {session ? "Dashboard" : "Login"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000" />
          <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000" />
        </div>

        <div className="container mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className={`space-y-8 transition-all duration-1000 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
            }`}>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                <Sparkles className="h-4 w-4" />
                Sistem Perencanaan Anggaran Terkini
              </div>
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Revolutionize
                <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {" "}Budget Planning
                </span>
              </h1>
              <p className="text-xl text-slate-600 leading-relaxed">
                e-PRABU menghadirkan solusi digital untuk perencanaan Rencana Anggaran Biaya (RAB) 
                yang <strong>efisien, transparan, dan terpercaya</strong>. 
                Kelola proyek dengan mudah, setujui dengan cepat.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/login">
                  <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-lg px-8 py-6 group">
                    Mulai Sekarang
                    <Rocket className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-2">
                  Lihat Demo
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
              <div className="flex items-center gap-8 pt-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-slate-600">99.9% Akurat</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <span className="text-sm text-slate-600">100% Aman</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-600" />
                  <span className="text-sm text-slate-600">50% Lebih Cepat</span>
                </div>
              </div>
            </div>

            {/* Hero Image/Mockup */}
            <div className={`relative transition-all duration-1000 delay-300 ${
              isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}>
              <div className="relative bg-white rounded-2xl shadow-2xl p-6 border border-slate-200">
                <div className="space-y-4">
                  {/* Mock Dashboard */}
                  <div className="flex items-center gap-3 pb-4 border-b">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg" />
                    <div>
                      <div className="h-3 w-32 bg-slate-200 rounded" />
                      <div className="h-2 w-24 bg-slate-100 rounded mt-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="bg-gradient-to-br from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-100">
                        <div className="h-2 w-16 bg-blue-200 rounded mb-2" />
                        <div className="h-4 w-20 bg-blue-300 rounded" />
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                        <div className="w-8 h-8 bg-green-100 rounded" />
                        <div className="flex-1">
                          <div className="h-2 w-full bg-slate-200 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* Floating Badges */}
              <div className="absolute -top-6 -right-6 bg-white px-4 py-2 rounded-full shadow-lg border border-green-200 animate-bounce">
                <span className="text-green-600 font-bold">✓ Verified</span>
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white px-4 py-2 rounded-full shadow-lg border border-blue-200">
                <span className="text-blue-600 font-bold">⚡ Fast</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white border-y">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            {[
              { icon: Target, value: "99.9%", label: "Accuracy Rate", color: "text-green-600" },
              { icon: Zap, value: "50%", label: "Faster Processing", color: "text-yellow-600" },
              { icon: Shield, value: "100%", label: "Data Security", color: "text-blue-600" },
              { icon: Award, value: "1000+", label: "Projects Managed", color: "text-purple-600" },
            ].map((stat, i) => (
              <div key={i} className="space-y-3">
                <stat.icon className={`h-12 w-12 mx-auto ${stat.color}`} />
                <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-slate-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-blue-100 text-blue-700">Fitur Unggulan</Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Kenapa Memilih <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">e-PRABU?</span>
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Dilengkapi fitur-fitur canggih untuk memaksimalkan efisiensi perencanaan anggaran Anda
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: FileText,
                title: "Digital RAB Management",
                desc: "Kelola Rencana Anggaran Biaya secara digital dengan interface yang intuitif dan mudah digunakan.",
                color: "from-blue-500 to-cyan-500",
              },
              {
                icon: CheckCircle2,
                title: "Smart Approval Workflow",
                desc: "Workflow approval terstruktur dengan notifikasi real-time untuk proses yang lebih cepat.",
                color: "from-green-500 to-emerald-500",
              },
              {
                icon: Lock,
                title: "Data Freeze Mechanism",
                desc: "Mekanisme freeze otomatis yang menjamin integritas data setelah approval. Tidak ada perubahan ilegal!",
                color: "from-red-500 to-orange-500",
              },
              {
                icon: FileText,
                title: "PDF Report Generator",
                desc: "Generate laporan RAB profesional dalam format PDF dengan satu klik. Siap cetak!",
                color: "from-purple-500 to-pink-500",
              },
              {
                icon: Zap,
                title: "Real-time Updates",
                desc: "Semua perubahan data langsung ter-update. Tidak perlu refresh manual!",
                color: "from-yellow-500 to-amber-500",
              },
              {
                icon: BarChart3,
                title: "Complete Audit Trail",
                desc: "Track semua aktivitas dengan audit log lengkap. Transparansi dan akuntabilitas terjamin.",
                color: "from-indigo-500 to-blue-500",
              },
            ].map((feature, i) => (
              <Card
                key={i}
                className="p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-blue-200 group"
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 bg-white">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-purple-100 text-purple-700">Cara Kerja</Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Simple as <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">1-2-3</span>
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Tiga langkah mudah untuk mengelola proyek dan RAB Anda
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Create Project",
                desc: "Staf membuat proyek baru dan menambahkan item RAB dengan mudah. Semua data dalam mode LIVE.",
                icon: FileText,
                color: "blue",
              },
              {
                step: "02",
                title: "Submit for Approval",
                desc: "Submit proyek untuk review. Data otomatis di-freeze untuk menjaga integritas.",
                icon: Clock,
                color: "amber",
              },
              {
                step: "03",
                title: "Approve & Execute",
                desc: "Atasan review dan approve. Project berjalan dengan data yang terjamin akurat.",
                icon: CheckCircle2,
                color: "green",
              },
            ].map((step, i) => (
              <div key={i} className="relative">
                <div className="text-center">
                  <div className={`w-20 h-20 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-${step.color}-200`}>
                    <step.icon className={`h-10 w-10 text-${step.color}-600`} />
                  </div>
                  <div className={`text-6xl font-bold text-${step.color}-200 mb-4`}>{step.step}</div>
                  <h3 className="text-2xl font-bold mb-3">{step.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
                {i < 2 && (
                  <ArrowRight className="hidden md:block absolute top-10 -right-4 h-8 w-8 text-slate-300" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 px-4 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Manfaat yang Anda Dapatkan
            </h2>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Tingkatkan produktivitas dan efisiensi perencanaan anggaran hingga 50%
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                icon: Zap,
                title: "Efisiensi Maksimal",
                desc: "Hemat waktu hingga 50% dalam proses perencanaan dan approval anggaran dengan automation cerdas.",
              },
              {
                icon: Shield,
                title: "Keamanan Terjamin",
                desc: "Data integrity dengan freeze mechanism. Nilai yang sudah diapprove tidak bisa diubah sembarangan.",
              },
              {
                icon: BarChart3,
                title: "Transparansi Penuh",
                desc: "Audit trail lengkap untuk setiap aktivitas. Track siapa melakukan apa dan kapan.",
              },
              {
                icon: Target,
                title: "Akurat & Terstruktur",
                desc: "Perhitungan otomatis dengan formula yang konsisten. Minim error, hasil maksimal.",
              },
            ].map((benefit, i) => (
              <Card key={i} className="p-8 bg-white/10 backdrop-blur-lg border-white/20 hover:bg-white/20 transition-all">
                <benefit.icon className="h-12 w-12 mb-4 text-white" />
                <h3 className="text-2xl font-bold mb-3 text-white">{benefit.title}</h3>
                <p className="text-blue-100 leading-relaxed">{benefit.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="container mx-auto text-center">
          <Sparkles className="h-16 w-16 mx-auto mb-6 text-blue-600" />
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Siap Revolusi <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Perencanaan Anggaran</span> Anda?
          </h2>
          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
            Bergabunglah dengan ratusan instansi yang telah mempercayai e-PRABU untuk mengelola anggaran mereka
          </p>
          <Link href="/login">
            <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-lg px-12 py-6 group">
              Masuk ke Dashboard
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <p className="text-sm text-slate-500 mt-4">Sudah punya akun? Login sekarang</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 bg-slate-900 text-white">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="text-xl font-bold">e-PRABU</div>
                <div className="text-sm text-slate-400">Sistem Perencanaan Anggaran Biaya</div>
              </div>
            </div>
            <div className="text-sm text-slate-400">
              &copy; 2025 e-PRABU. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}