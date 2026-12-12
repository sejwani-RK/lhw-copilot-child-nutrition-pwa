"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { calculateMuacTriage, ChildRecord } from "@/lib/triage";
import { sindhiToUrduReadable } from "@/lib/speech";
import {
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserPlus,
  RefreshCw,
  Camera,
  Loader2,
  Trash2,
  Utensils,
  Volume2,
  Square,
  Headphones,
} from "lucide-react";

type Lang = "en" | "ur" | "sd";

const LANG_VOICE_CONFIG: Record<
  Lang,
  {
    codes: string[];
    fallbackLang: string;
    rate: number;
    pitch: number;
    volume: number;
  }
> = {
  en: {
    codes: ["en-US", "en-GB", "en"],
    fallbackLang: "en-US",
    rate: 1.0,
    pitch: 1.05,
    volume: 0.95,
  },
  ur: {
    codes: ["ur-PK", "ur"],
    fallbackLang: "ur-PK",
    rate: 0.95,
    pitch: 1.1,
    volume: 0.95,
  },
  sd: {
    codes: ["sd-PK", "sd", "ur-PK", "ur"],
    fallbackLang: "sd-PK",
    rate: 0.95,
    pitch: 1.1,
    volume: 0.95,
  },
};

const UI_TEXT = {
  en: {
    title: "LHW Child Nutrition Copilot",
    subtitle: "Sindh Field Screening & Triage",
    online: "Online — Auto-Sync Active",
    offline: "Offline Mode — Saving Locally",
    pendingBadge: "Pending Sync",
    scanCard: "Snap / Upload Paper Health Card (AI OCR)",
    scanningCard: "Scanning Health Card...",
    childName: "Child Name",
    ageMonths: "Age (Months)",
    weightKg: "Weight (kg)",
    muacCm: "MUAC (cm)",
    district: "District",
    village: "Village / Goth",
    notes: "Notes / Vaccines / Growth Remarks",
    saveBtn: "Save Screening Record",
    saving: "Saving...",
    recentTitle: "Recent Field Screenings",
    synced: "Synced",
    queued: "Queued Offline",
    listenBtn: "Listen",
    stopBtn: "Stop",
    generatePlan: "Generate Sindh Diet Plan",
    regeneratePlan: "Regenerate Diet Plan",
    generating: "Generating...",
    listenIn: "Listen to diet plan in:",
    loadingAudio: "Preparing audio...",
    nowPlaying: "Now playing",
    langNames: { en: "English", ur: "اردو", sd: "سنڌي" },
    noVoiceNotice:
      "No matching voice found on this device—text is shown in script above.",
  },
  ur: {
    title: "لیڈی ہیلتھ ورکر نیوٹریشن کوپائلٹ",
    subtitle: "سندھ فیلڈ اسکریننگ اور فوری تشخیص",
    online: "آن لائن — آٹو سنک فعال ہے",
    offline: "آف لائن موڈ — مقامی طور پر محفوظ ہو رہا ہے",
    pendingBadge: "سنک کے منتظر",
    scanCard: "کاغذی ہیلتھ کارڈ کی تصویر لیں / اپ لوڈ کریں (AI OCR)",
    scanningCard: "ہیلتھ کارڈ پڑھا جا رہا ہے...",
    childName: "بچے کا نام",
    ageMonths: "عمر (مہینے)",
    weightKg: "وزن (کلو)",
    muacCm: "MUAC (سم)",
    district: "ضلع",
    village: "گاؤں / گوٹھ",
    notes: "نوٹس / ویکسین / نشوونما کی تفصیل",
    saveBtn: "ریکارڈ محفوظ کریں",
    saving: "محفوظ ہو رہا ہے...",
    recentTitle: "حالیہ فیلڈ اسکریننگ",
    synced: "سنک شدہ",
    queued: "آف لائن محفوظ",
    listenBtn: "سنیں",
    stopBtn: "روکیں",
    generatePlan: "غذائی منصوبہ بنائیں",
    regeneratePlan: "نیا غذائی منصوبہ بنائیں",
    generating: "تیار ہو رہا ہے...",
    listenIn: "غذائی منصوبہ سنیں:",
    loadingAudio: "آڈیو تیار ہو رہی ہے...",
    nowPlaying: "چل رہا ہے",
    langNames: { en: "English", ur: "اردو", sd: "سنڌي" },
    noVoiceNotice:
      "اس ڈیوائس پر اردو آواز دستیاب نہیں ہے—متن اوپر تحریری صورت میں موجود ہے۔",
  },
  sd: {
    title: "ليڊي هيلٿ ورڪر نيوٽريشن ڪوپائليٽ",
    subtitle: "سنڌ فيلڊ اسڪريننگ ۽ فوري سڃاڻپ",
    online: "آن لائن — آٽو سنڪ فعال آهي",
    offline: "آف لائن موڊ — لوڪل محفوظ ٿي رهيو آهي",
    pendingBadge: "سنڪ جي انتظار ۾",
    scanCard: "ڪاغذِي هيلٿ ڪارڊ جي تصوير کڻو / اپ لوڊ ڪريو (AI OCR)",
    scanningCard: "هيلٿ ڪارڊ پڙهيو پيو وڃي...",
    childName: "ٻار جو نالو",
    ageMonths: "عمر (مهينا)",
    weightKg: "وزن (ڪلو)",
    muacCm: "MUAC (سم)",
    district: "ضلعو",
    village: "ڳوٺ / گوٺ",
    notes: "نوٽس / ويڪسين / واڌ ويجهه جا تفصيل",
    saveBtn: "ريڪارڊ محفوظ ڪريو",
    saving: "محفوظ ٿي رهيو آهي...",
    recentTitle: "تازيون فيلڊ اسڪريننگون",
    synced: "سنڪ ٿيل",
    queued: "آف لائن محفوظ",
    listenBtn: "ٻڌو",
    stopBtn: "روڪيو",
    generatePlan: "غذائي رٿا ٺاهيو",
    regeneratePlan: "نئين غذائي رٿا ٺاهيو",
    generating: "تيار ٿي رهي آهي...",
    listenIn: "غذائي رٿا ٻڌو:",
    loadingAudio: "آڊيو تيار ٿي رهي آهي...",
    nowPlaying: "هلي رهيو آهي",
    langNames: { en: "English", ur: "اردو", sd: "سنڌي" },
    noVoiceNotice:
      "هن ڊوائيس تي سنڌي آواز موجود ناهي—متن مٿي لکيل صورت ۾ ڏيکاريل آهي.",
  },
};

export default function LhwFieldView() {
  const [lang, setLang] = useState<Lang>("en");
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [records, setRecords] = useState<ChildRecord[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);

  // Form states
  const [childName, setChildName] = useState("");
  const [ageMonths, setAgeMonths] = useState("18");
  const [weightKg, setWeightKg] = useState("7.4");
  const [muacCm, setMuacCm] = useState("11.2");
  const [district, setDistrict] = useState<ChildRecord["district"]>("Tharparkar");
  const [village, setVillage] = useState("Mithi Goth");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // OCR states
  const [scanningCard, setScanningCard] = useState(false);
  const [ocrMessage, setOcrMessage] = useState("");

  // Diet plan & audio states
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  // speakingKey / loadingKey are `${recordId}:${lang}`
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [planViewLang, setPlanViewLang] = useState<Record<string, Lang>>({});
  const [dietNotice, setDietNotice] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const playTokenRef = useRef<number>(0);

  const t = UI_TEXT[lang];
  const parsedMuac = parseFloat(muacCm) || 0;
  const liveTriage = calculateMuacTriage(parsedMuac);

  const stopAllAudio = () => {
    playTokenRef.current += 1; // cancel any in-flight audio request
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeakingKey(null);
    setLoadingKey(null);
    setAudioProgress(0);
  };

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, "screenings"),
      orderBy("createdAt", "desc"),
      limit(15)
    );

    const unsubscribe = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        let queued = 0;
        const list: ChildRecord[] = snapshot.docs.map((docSnap) => {
          const isPending = docSnap.metadata.hasPendingWrites;
          if (isPending) queued++;
          return {
            id: docSnap.id,
            ...(docSnap.data() as Omit<ChildRecord, "id">),
            isPendingSync: isPending,
          };
        });
        setRecords(list);
        setPendingCount(queued);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleCardUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanningCard(true);
    setOcrMessage("Reading handwritten register with Gemini...");

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64String = (reader.result as string).split(",")[1];
        const res = await fetch("/api/digitize-card", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: base64String,
            mimeType: file.type || "image/jpeg",
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setOcrMessage(`OCR Error: ${data.error || "Request failed"}`);
          return;
        }

        if (data.childName && String(data.childName).toLowerCase() !== "unknown") {
          setChildName(String(data.childName));
        }
        if (data.ageMonths) setAgeMonths(String(data.ageMonths));
        if (data.weightKg) setWeightKg(String(data.weightKg));
        if (data.muacCm) setMuacCm(String(data.muacCm));
        if (data.village && String(data.village).toLowerCase() !== "unknown") {
          setVillage(String(data.village));
        }
        if (data.notes) setNotes(String(data.notes));

        setOcrMessage("Extracted fields from card—review and save.");
      } catch (err) {
        console.error(err);
        setOcrMessage("Network error while reading card. Check your connection.");
      } finally {
        setScanningCard(false);
        e.target.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim() || parsedMuac <= 0) return;

    setSaving(true);
    const newRecord: Omit<ChildRecord, "id" | "isPendingSync"> = {
      childName: childName.trim(),
      ageMonths: Number(ageMonths) || 12,
      weightKg: Number(weightKg) || 8.0,
      muacCm: parsedMuac,
      district,
      village: village.trim() || "Rural Unit",
      status: liveTriage.status,
      notes: notes.trim(),
      createdAt: Date.now(),
    };

    try {
      addDoc(collection(db, "screenings"), newRecord);
      setChildName("");
      setNotes("");
      setOcrMessage("");
    } catch (err) {
      console.error("Error saving screening:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (speakingKey?.startsWith(`${id}:`) || loadingKey?.startsWith(`${id}:`)) {
      stopAllAudio();
    }
    try {
      deleteDoc(doc(db, "screenings", id));
    } catch (err) {
      console.error("Error deleting screening:", err);
    }
  };

  const getPlanText = (rec: ChildRecord, planLang: Lang): string =>
    (planLang === "ur"
      ? rec.dietPlanUrdu
      : planLang === "sd"
      ? rec.dietPlanSindhi
      : rec.dietPlanEn) || "";

  const speakByLanguage = async (
    recordId: string,
    textToSpeak: string,
    targetLang: Lang
  ) => {
    if (!textToSpeak.trim()) return;
    const key = `${recordId}:${targetLang}`;

    // Tapping the active language again stops playback.
    if (speakingKey === key || loadingKey === key) {
      stopAllAudio();
      return;
    }

    stopAllAudio();
    setDietNotice("");
    const token = playTokenRef.current;
    const cfg = LANG_VOICE_CONFIG[targetLang];

    const tryBrowserSpeech = () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return false;
      }
      const voices = window.speechSynthesis.getVoices();
      // Prefer a voice in the target language; for Sindhi, the codes list
      // falls back to an Urdu voice, which reads transliterated Sindhi well.
      let matchedVoice: SpeechSynthesisVoice | undefined;
      for (const code of cfg.codes) {
        matchedVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith(code.toLowerCase())
        );
        if (matchedVoice) break;
      }
      if (!matchedVoice) return false;

      const spoken =
        targetLang === "sd" &&
        matchedVoice &&
        !matchedVoice.lang.toLowerCase().startsWith("sd")
          ? sindhiToUrduReadable(textToSpeak)
          : textToSpeak;

      const utterance = new SpeechSynthesisUtterance(spoken);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      } else {
        utterance.lang = cfg.fallbackLang;
      }
      utterance.rate = cfg.rate;
      utterance.pitch = cfg.pitch;
      utterance.volume = cfg.volume;
      utterance.onend = () => setSpeakingKey(null);
      utterance.onerror = () => {
        setSpeakingKey(null);
        setDietNotice(t.noVoiceNotice);
      };

      setSpeakingKey(key);
      window.speechSynthesis.speak(utterance);
      return true;
    };

    const playAudioUrl = async (url: string) => {
      const audio = new Audio(url);
      audio.volume = cfg.volume;
      audioRef.current = audio;
      audio.ontimeupdate = () => {
        if (audio.duration > 0) {
          setAudioProgress(audio.currentTime / audio.duration);
        }
      };
      audio.onended = () => {
        setSpeakingKey(null);
        setAudioProgress(0);
      };
      setLoadingKey(null);
      setSpeakingKey(key);
      await audio.play();
    };

    // 1. Replay cached audio instantly (also works offline after first play).
    const cacheKey = `${key}:${textToSpeak.length}:${textToSpeak.slice(0, 40)}`;
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playAudioUrl(cached);
        return;
      } catch {
        audioCacheRef.current.delete(cacheKey);
      }
    }

    // 2. English: device voice first (fast, works offline).
    if (targetLang === "en" && tryBrowserSpeech()) {
      return;
    }

    // 3. Urdu / Sindhi (and English without a device voice): server
    //    neural voice via /api/speak-plan.
    if (isOnline) {
      setLoadingKey(key);
      try {
        const res = await fetch("/api/speak-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: textToSpeak, lang: targetLang }),
        });
        const data = await res.json();
        if (token !== playTokenRef.current) return; // user stopped / switched

        if (res.ok && data.audioBase64) {
          const url = `data:${data.mimeType || "audio/mpeg"};base64,${
            data.audioBase64
          }`;
          audioCacheRef.current.set(cacheKey, url);
          await playAudioUrl(url);
          return;
        }
      } catch {
        // Fall through to browser speech fallback
      }
      if (token !== playTokenRef.current) return;
      setLoadingKey(null);
    }

    // 4. Offline or server failed: try the device voice.
    if (!tryBrowserSpeech()) {
      setSpeakingKey(null);
      setDietNotice(t.noVoiceNotice);
    }
  };

  const handleListen = (rec: ChildRecord, code: Lang) => {
    if (!rec.id) return;
    setPlanViewLang((prev) => ({ ...prev, [rec.id!]: code }));
    speakByLanguage(rec.id, getPlanText(rec, code), code);
  };

  const handleGenerateDietPlan = async (rec: ChildRecord) => {
    if (!rec.id) return;
    if (!isOnline) {
      setDietNotice("Connect to the internet to generate a new AI diet plan.");
      return;
    }

    setGeneratingId(rec.id);
    setDietNotice("");

    try {
      const res = await fetch("/api/diet-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName: rec.childName,
          ageMonths: rec.ageMonths,
          weightKg: rec.weightKg,
          muacCm: rec.muacCm,
          status: rec.status,
          district: rec.district,
          village: rec.village,
          notes: rec.notes || "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setDietNotice(`Diet Plan Error: ${data.error || "Request failed"}`);
        return;
      }

      updateDoc(doc(db, "screenings", rec.id), {
        dietPlanEn: data.planEn || "",
        dietPlanUrdu: data.planUr || "",
        dietPlanSindhi: data.planSd || "",
      });
      setPlanViewLang((prev) => ({ ...prev, [rec.id!]: lang }));
    } catch (err) {
      console.error(err);
      setDietNotice("Network error while generating diet plan.");
    } finally {
      setGeneratingId(null);
    }
  };

  const renderPlanBox = (rec: ChildRecord) => {
    const viewLang = planViewLang[rec.id!] || lang;
    const shownText =
      getPlanText(rec, viewLang) ||
      rec.dietPlanUrdu ||
      rec.dietPlanEn ||
      "";
    return (
      <div className="mt-2 rounded-lg border border-teal-200 bg-white overflow-hidden">
        {/* Audio language picker: English / Urdu / Sindhi */}
        <div className="px-2.5 pt-2 pb-1.5 bg-teal-50/70 border-b border-teal-100">
          <p className="flex items-center gap-1 text-[11px] font-bold text-teal-900 mb-1.5">
            <Headphones className="w-3.5 h-3.5" />
            {t.listenIn}
          </p>
          <div className="grid grid-cols-3 gap-1.5" dir="ltr">
            {(["en", "ur", "sd"] as Lang[]).map((code) => {
              const key = `${rec.id}:${code}`;
              const text = getPlanText(rec, code);
              const isPlaying = speakingKey === key;
              const isLoading = loadingKey === key;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={!text}
                  data-testid={`listen-${code}`}
                  aria-label={`Listen in ${UI_TEXT.en.langNames[code]}`}
                  onClick={() => handleListen(rec, code)}
                  className={`relative overflow-hidden inline-flex items-center justify-center gap-1 text-xs font-bold px-2 py-1.5 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isPlaying || isLoading
                      ? "bg-teal-700 border-teal-700 text-white"
                      : viewLang === code
                      ? "bg-white border-teal-600 text-teal-900"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {isPlaying && (
                    <span
                      className="absolute inset-y-0 left-0 bg-teal-500/60 transition-[width] duration-200"
                      style={{ width: `${Math.round(audioProgress * 100)}%` }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1">
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="w-3 h-3" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    {t.langNames[code]}
                  </span>
                </button>
              );
            })}
          </div>
          {(loadingKey?.startsWith(`${rec.id}:`) ||
            speakingKey?.startsWith(`${rec.id}:`)) && (
            <p className="text-[10px] text-teal-800 mt-1 font-medium">
              {loadingKey?.startsWith(`${rec.id}:`)
                ? t.loadingAudio
                : `${t.nowPlaying}: ${
                    t.langNames[
                      (speakingKey!.split(":")[1] as Lang) || "en"
                    ]
                  } — ${t.stopBtn} ■`}
            </p>
          )}
        </div>
        <div
          dir={viewLang === "ur" || viewLang === "sd" ? "rtl" : "ltr"}
          className={`p-2.5 text-slate-800 leading-relaxed ${
            viewLang === "en" ? "text-xs" : "text-sm"
          }`}
        >
          {shownText}
        </div>
      </div>
    );
  };

  const badgeColors = {
    RED: "bg-red-100 border-red-500 text-red-900",
    YELLOW: "bg-amber-100 border-amber-500 text-amber-900",
    GREEN: "bg-emerald-100 border-emerald-500 text-emerald-900",
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen shadow-lg border-x border-slate-200 pb-12">
      {/* Top Connectivity & Sync Status Banner */}
      <div
        className={`px-4 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors ${
          isOnline ? "bg-emerald-700 text-white" : "bg-amber-600 text-white"
        }`}
      >
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="w-4 h-4" />
          ) : (
            <WifiOff className="w-4 h-4" />
          )}
          <span>{isOnline ? t.online : t.offline}</span>
        </div>
        {pendingCount > 0 && (
          <span className="bg-white/20 px-2 py-0.5 rounded-full flex items-center gap-1">
            <RefreshCw className="w-3 h-3 animate-spin" />
            {pendingCount} {t.pendingBadge}
          </span>
        )}
      </div>

      {/* Header + Language Toggle */}
      <div className="p-4 bg-teal-900 text-white">
        <div className="flex justify-between items-start gap-2">
          <div>
            <h1 className="text-lg font-bold leading-tight">{t.title}</h1>
            <p className="text-teal-200 text-xs mt-0.5">{t.subtitle}</p>
          </div>
          <div className="flex bg-teal-950 rounded-lg p-0.5 text-xs font-medium shrink-0">
            {(["en", "ur", "sd"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLang(code);
                  setDietNotice("");
                }}
                className={`px-2 py-1 rounded-md transition ${
                  lang === code
                    ? "bg-teal-500 text-white font-bold"
                    : "text-teal-300 hover:text-white"
                }`}
              >
                {code === "en" ? "EN" : code === "ur" ? "اردو" : "سنڌي"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4">
        {/* Live Local MUAC Triage Alert Box */}
        <div
          className={`p-3.5 rounded-xl border-l-4 transition-all ${
            badgeColors[liveTriage.status]
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider">
              WHO MUAC TRIAGE: {liveTriage.status}
            </span>
            {liveTriage.status === "RED" ? (
              <AlertTriangle className="w-5 h-5 text-red-600" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            )}
          </div>
          <p className="font-bold text-sm mt-1">
            {lang === "ur"
              ? liveTriage.labelUr
              : lang === "sd"
              ? liveTriage.labelSd
              : liveTriage.labelEn}
          </p>
          <p className="text-xs mt-1 opacity-90">{liveTriage.action}</p>
        </div>

        {/* Paper Card Scanner (Gemini Multimodal OCR) */}
        <div className="mt-4 p-3 rounded-xl border border-dashed border-teal-600 bg-teal-50/60">
          <label className="flex items-center justify-center gap-2 py-2 px-3 bg-white border border-teal-300 rounded-lg text-xs font-bold text-teal-900 hover:bg-teal-100/60 cursor-pointer transition">
            {scanningCard ? (
              <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
            ) : (
              <Camera className="w-4 h-4 text-teal-700" />
            )}
            <span>{scanningCard ? t.scanningCard : t.scanCard}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCardUpload}
              className="hidden"
            />
          </label>
          {ocrMessage && (
            <p className="text-[11px] text-teal-900 mt-2 font-medium">
              {ocrMessage}
            </p>
          )}
        </div>

        {/* Child Screening Form */}
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.childName} *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Ayesha Bano"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-teal-600 outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.ageMonths}
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={ageMonths}
                onChange={(e) => setAgeMonths(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.weightKg}
              </label>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-teal-800 mb-1">
                {t.muacCm} *
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={muacCm}
                onChange={(e) => setMuacCm(e.target.value)}
                className="w-full px-2.5 py-2 border-2 border-teal-600 rounded-lg text-sm font-bold text-slate-900 bg-teal-50/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.district}
              </label>
              <select
                value={district}
                onChange={(e) =>
                  setDistrict(e.target.value as ChildRecord["district"])
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
              >
                <option value="Tharparkar">Tharparkar</option>
                <option value="Umerkot">Umerkot</option>
                <option value="Badin">Badin</option>
                <option value="Sanghar">Sanghar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.village}
              </label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.notes}
            </label>
            <input
              type="text"
              placeholder="e.g., Measles vaccine done, low appetite"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {saving ? t.saving : t.saveBtn}
          </button>
        </form>

        {/* Saved & Queued Records List */}
        <div className="mt-6">
          {dietNotice && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 mb-2">
              {dietNotice}
            </p>
          )}
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            {t.recentTitle} <span dir="ltr">({records.length})</span>
          </h2>
          <div className="space-y-2">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">
                        {rec.childName}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          rec.status === "RED"
                            ? "bg-red-600 text-white"
                            : rec.status === "YELLOW"
                            ? "bg-amber-500 text-white"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {rec.status} • {rec.muacCm} cm
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {rec.ageMonths}m • {rec.weightKg}kg • {rec.village},{" "}
                      {rec.district}
                    </p>
                    {rec.notes && (
                      <p className="text-[11px] text-slate-600 mt-0.5 italic">
                        {rec.notes}
                      </p>
                    )}
                  </div>

                  {/* Sync Indicator Badge + Delete Button */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {rec.isPendingSync ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-1 rounded-md">
                        <Clock className="w-3 h-3" />
                        {t.queued}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-md">
                        <CheckCircle2 className="w-3 h-3" />
                        {t.synced}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      title="Delete record"
                      aria-label={`Delete ${rec.childName}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Localized Sindh Diet Plan & Trilingual Audio Controls */}
                <div className="mt-2.5 pt-2.5 border-t border-slate-200">
                  <button
                    type="button"
                    disabled={generatingId === rec.id}
                    onClick={() => handleGenerateDietPlan(rec)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-100/80 hover:bg-teal-200/70 px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-60"
                  >
                    {generatingId === rec.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Utensils className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {generatingId === rec.id
                        ? t.generating
                        : rec.dietPlanEn || rec.dietPlanUrdu || rec.dietPlanSindhi
                        ? t.regeneratePlan
                        : t.generatePlan}
                    </span>
                  </button>

                  {(rec.dietPlanUrdu || rec.dietPlanSindhi || rec.dietPlanEn) &&
                    renderPlanBox(rec)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}