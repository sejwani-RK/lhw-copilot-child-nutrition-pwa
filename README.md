# 🩺 Sindh LHW Nutrition Copilot
**Offline-First AI Field Screening, MUAC Triage & Trilingual Audio Guidance for Rural Sindh**

[![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?logo=next.js)](https://nextjs.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_Offline-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/AI-Google_Gemini_SDK-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

## 🌍 The Problem
In rural districts of Sindh (Tharparkar, Umerkot, Badin, Sanghar), **Lady Health Workers (LHWs)** serve as the frontline defense against child malnutrition. However, field visits face four major bottlenecks:
1. **Unreliable Connectivity:** Weak or absent cellular data in remote *goths* (villages) interrupts cloud apps.
2. **Paper Register Delays:** Manual data entry slows down household visits and delays district-level reporting.
3. **Language & Literacy Barriers:** Caregivers need affordable, locally sourced meal guidance spoken aloud in **Sindhi** or **Urdu**, not just English text.
4. **Slow Escalation:** District health supervisors often receive malnutrition metrics weeks late rather than in real time.

## 💡 Our Solution
**Sindh LHW Nutrition Copilot** is an offline-first Progressive Web App (PWA) connecting frontline health workers directly to district supervisors:

* **⚡ Instant WHO MUAC Triage:** Live color-coded classification (`RED` < 11.5 cm SAM, `YELLOW` 11.5–12.4 cm MAM, `GREEN` ≥ 12.5 cm Normal) with immediate clinical referral guidance.
* **📷 AI Paper Health Card OCR:** Snap a photo of a handwritten register/health card; Gemini extracts child name, age, weight, MUAC, and notes in seconds.
* **🗣️ Trilingual Diet Plans + Audio (`EN` / `اردو` / `سنڌي`):** Generates culturally tailored Sindh nutrition plans (using local staples like *bajra*, *moong daal*, *khichdi*, and eggs) with multi-language voice playback and client-side audio caching.
* **📶 Offline-First Firestore Sync:** Saves screenings locally when offline (`Queued Offline`) and automatically syncs to Firestore once connectivity returns (`Synced`).
* **📊 District Supervisor Dashboard (`/supervisor`):** Live KPIs, district filtering, CSV exports, and AI-generated district action briefs.

## 🛠️ Tech Stack
* **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons
* **Offline Database & Real-Time Sync:** Firebase Firestore (`persistentLocalCache`)
* **Multimodal AI & Generation:** Google GenAI SDK (`@google/genai`)
* **Trilingual Speech Pipeline:** Custom Sindhi-to-Urdu phonetic mapping (`src/lib/speech.ts`), server TTS API (`/api/speak-plan`), and browser `speechSynthesis` fallback

## 🚀 Local Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/sejwani-RK/lhw-copilot-child-nutrition-pwa.git](https://github.com/sejwani-RK/lhw-copilot-child-nutrition-pwa.git)cd lhw-copilot-child-nutrition-pwa
