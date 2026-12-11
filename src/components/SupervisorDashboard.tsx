"use client";

import React, { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ChildRecord } from "@/lib/triage";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";

const DISTRICTS: Array<ChildRecord["district"]> = [
  "Tharparkar",
  "Umerkot",
  "Badin",
  "Sanghar",
];

export default function SupervisorDashboard() {
  const [records, setRecords] = useState<ChildRecord[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [brief, setBrief] = useState<string>("");
  const [loadingBrief, setLoadingBrief] = useState<boolean>(false);
  const [briefError, setBriefError] = useState<string>("");

  useEffect(() => {
    const q = query(
      collection(db, "screenings"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ChildRecord[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<ChildRecord, "id">),
      }));
      setRecords(list);
    });
    return () => unsubscribe();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const matchDistrict =
        selectedDistrict === "ALL" || rec.district === selectedDistrict;
      const matchStatus =
        selectedStatus === "ALL" || rec.status === selectedStatus;
      return matchDistrict && matchStatus;
    });
  }, [records, selectedDistrict, selectedStatus]);

  const stats = useMemo(() => {
    const base =
      selectedDistrict === "ALL"
        ? records
        : records.filter((r) => r.district === selectedDistrict);

    const total = base.length;
    const red = base.filter((r) => r.status === "RED").length;
    const yellow = base.filter((r) => r.status === "YELLOW").length;
    const green = base.filter((r) => r.status === "GREEN").length;
    const samRate = total > 0 ? ((red / total) * 100).toFixed(1) : "0.0";

    return { total, red, yellow, green, samRate };
  }, [records, selectedDistrict]);

  const districtBreakdown = useMemo(() => {
    return DISTRICTS.map((dist) => {
      const items = records.filter((r) => r.district === dist);
      return {
        district: dist,
        total: items.length,
        red: items.filter((r) => r.status === "RED").length,
        yellow: items.filter((r) => r.status === "YELLOW").length,
        green: items.filter((r) => r.status === "GREEN").length,
      };
    });
  }, [records]);

  const handleGenerateBrief = async () => {
    setLoadingBrief(true);
    setBriefError("");
    try {
      const redCases = records
        .filter(
          (r) =>
            r.status === "RED" &&
            (selectedDistrict === "ALL" || r.district === selectedDistrict)
        )
        .slice(0, 10)
        .map((r) => ({
          name: r.childName,
          ageMonths: r.ageMonths,
          muacCm: r.muacCm,
          village: r.village,
          district: r.district,
        }));

      const res = await fetch("/api/district-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtFilter: selectedDistrict,
          stats,
          redCases,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setBriefError(data.error || "Failed to generate DHO brief.");
        return;
      }
      setBrief(data.brief);
    } catch {
      setBriefError("Network error while generating executive brief.");
    } finally {
      setLoadingBrief(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Child Name",
      "Age (Months)",
      "Weight (kg)",
      "MUAC (cm)",
      "Triage Status",
      "District",
      "Village",
      "Notes",
    ];
    const rows = filteredRecords.map((r) => [
      `"${(r.childName || "").replace(/"/g, '""')}"`,
      r.ageMonths,
      r.weightKg,
      r.muacCm,
      r.status,
      r.district,
      `"${(r.village || "").replace(/"/g, '""')}"`,
      `"${(r.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `sindh_nutrition_screenings_${selectedDistrict.toLowerCase()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      {/* Header */}
      <header className="bg-teal-950 text-white px-6 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-teal-300">
              Sindh Department of Health • Lady Health Worker Program
            </span>
            <h1 className="text-2xl font-bold mt-0.5">
              District Nutrition Supervisor Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-800 hover:bg-teal-700 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV ({filteredRecords.length})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-6 space-y-6">
        {/* Filters Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase">
            <Filter className="w-4 h-4 text-teal-700" />
            <span>Filter Surveillance Data:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium bg-white"
            >
              <option value="ALL">All Sindh Districts</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium bg-white"
            >
              <option value="ALL">All Triage Levels</option>
              <option value="RED">RED — Severe (SAM)</option>
              <option value="YELLOW">YELLOW — Moderate (MAM)</option>
              <option value="GREEN">GREEN — Healthy</option>
            </select>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Total Screened</span>
              <Users className="w-5 h-5 text-teal-700" />
            </div>
            <p className="text-3xl font-extrabold mt-2">{stats.total}</p>
            <p className="text-xs text-slate-500 mt-1">
              Live LHW field records synced
            </p>
          </div>

          <div className="bg-red-50 p-5 rounded-xl border border-red-200 shadow-sm">
            <div className="flex items-center justify-between text-red-700">
              <span className="text-xs font-bold uppercase">
                RED — SAM Cases
              </span>
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-extrabold text-red-900 mt-2">
              {stats.red}
            </p>
            <p className="text-xs text-red-700 mt-1">
              SAM Prevalence: {stats.samRate}% (MUAC &lt; 11.5 cm)
            </p>
          </div>

          <div className="bg-amber-50 p-5 rounded-xl border border-amber-200 shadow-sm">
            <div className="flex items-center justify-between text-amber-800">
              <span className="text-xs font-bold uppercase">
                YELLOW — MAM Cases
              </span>
              <Activity className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-3xl font-extrabold text-amber-900 mt-2">
              {stats.yellow}
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Home diet &amp; LHW counseling
            </p>
          </div>

          <div className="bg-emerald-50 p-5 rounded-xl border border-emerald-200 shadow-sm">
            <div className="flex items-center justify-between text-emerald-800">
              <span className="text-xs font-bold uppercase">
                GREEN — Healthy
              </span>
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-900 mt-2">
              {stats.green}
            </p>
            <p className="text-xs text-emerald-800 mt-1">
              Routine monthly monitoring
            </p>
          </div>
        </div>

        {/* District Breakdown + AI DHO Brief */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* District Comparison Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-teal-700" />
              <h2 className="font-bold text-base">
                District Malnutrition Breakdown
              </h2>
            </div>

            <div className="space-y-4">
              {districtBreakdown.map((d) => {
                const redPct = d.total > 0 ? (d.red / d.total) * 100 : 0;
                const yellowPct = d.total > 0 ? (d.yellow / d.total) * 100 : 0;
                const greenPct = d.total > 0 ? (d.green / d.total) * 100 : 0;

                return (
                  <div key={d.district}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>{d.district}</span>
                      <span className="text-slate-500">
                        {d.total} total ({d.red} RED • {d.yellow} YEL • {d.green}{" "}
                        GRN)
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${redPct}%` }}
                        className="bg-red-600 h-full"
                        title={`RED: ${d.red}`}
                      />
                      <div
                        style={{ width: `${yellowPct}%` }}
                        className="bg-amber-500 h-full"
                        title={`YELLOW: ${d.yellow}`}
                      />
                      <div
                        style={{ width: `${greenPct}%` }}
                        className="bg-emerald-600 h-full"
                        title={`GREEN: ${d.green}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI District Health Officer (DHO) Brief */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-teal-700" />
                  <h2 className="font-bold text-base">
                    AI District Health Officer Brief
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={loadingBrief || stats.total === 0}
                  onClick={handleGenerateBrief}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {loadingBrief ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {loadingBrief ? "Analyzing..." : "Generate Action Brief"}
                </button>
              </div>

              {briefError && (
                <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-lg border border-red-200">
                  {briefError}
                </p>
              )}

              {brief ? (
                <div className="p-3.5 rounded-lg bg-teal-50/60 border border-teal-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                  {brief}
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Click <strong>Generate Action Brief</strong> to synthesize
                  real-time SAM hotspots, Stabilization Center referral
                  priorities, and RUTF supply recommendations using Gemini.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Live Screening Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-teal-700" />
              <h2 className="font-bold text-base">
                Field Screening Surveillance Log ({filteredRecords.length})
              </h2>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">Child Name</th>
                  <th className="py-3 px-4">Age / Weight</th>
                  <th className="py-3 px-4">MUAC</th>
                  <th className="py-3 px-4">Triage</th>
                  <th className="py-3 px-4">District / Goth</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-slate-400"
                    >
                      No screening records match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {rec.childName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {rec.ageMonths}m • {rec.weightKg} kg
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {rec.muacCm} cm
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            rec.status === "RED"
                              ? "bg-red-600 text-white"
                              : rec.status === "YELLOW"
                              ? "bg-amber-500 text-white"
                              : "bg-emerald-600 text-white"
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {rec.district} — {rec.village}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                        {rec.notes || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}