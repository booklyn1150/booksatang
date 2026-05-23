import React, { useState, useRef } from "react";
import { Upload, Camera, FileCheck, Loader2, Sparkles, AlertCircle, RefreshCw, ChevronRight } from "lucide-react";
import { ReceiptScanResult, CATEGORIES_EXPENSE } from "../types";

interface ReceiptScannerProps {
  onScanComplete: (result: ReceiptScanResult) => void;
}

export default function ReceiptScanner({ onScanComplete }: ReceiptScannerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ReceiptScanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable fields state
  const [merchant, setMerchant] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState("");
  const [tax, setTax] = useState<number>(0);
  const [items, setItems] = useState<Array<{ name: string; quantity: number; price: number }>>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loaderSteps = [
    "🚀 กำลังอัปโหลดภาพใบเสร็จเข้าสู่ sandbox...",
    "🔍 แปลงภาพออพติคัล (OCR) ด้วยพลังของ Gemini 3.5 Flash...",
    "🧠 วิเคราะห์รายละเอียดสินค้า ภาษีมูลค่าเพิ่ม (VAT) และร้านค้า...",
    "🤖 คลาสสิฟายหมวดหมู่รายรับรายจ่ายอัตโนมัติ..."
  ];

  const triggerLoaderAnimation = () => {
    setLoading(true);
    setLoadingStep(0);
    const interval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev >= loaderSteps.length - 1) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return interval;
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("กรุณาเลือกเฉพาะไฟล์ภาพเท่านั้น (.png, .jpg, .jpeg)");
      return;
    }

    setErrorMsg(null);
    setScanResult(null);

    // Create image preview local URL
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Start loader
    const intervalId = triggerLoaderAnimation();

    try {
      // Re-read file to raw base64
      const base64Promise = new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });

      const base64Data = await base64Promise;

      const response = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: file.type,
        })
      });

      clearInterval(intervalId);

      const json = await response.json();
      if (json.success && json.data) {
        const res: ReceiptScanResult = json.data;
        setScanResult(res);
        setMerchant(res.merchant || "");
        setDate(res.date || new Date().toISOString().split("T")[0]);
        setAmount(res.totalAmount || 0);
        setCategory(res.inferredCategory || CATEGORIES_EXPENSE[0]);
        setTax(res.tax || 0);
        setItems(res.items || []);
        
        if (json.isSimulated) {
          setErrorMsg("💡 ข้อมูลนี้มาจากระบบจำลองเนื่องจากเซิร์ฟเวอร์ยังไม่ได้เปิดใช้งานคีย์ Gemini API");
        }
      } else {
        throw new Error(json.error || "เกิดข้อผิดพลาดในการสแกนสลิป");
      }
    } catch (err: any) {
      clearInterval(intervalId);
      console.error(err);
      setErrorMsg(err.message || "การสแกนผ่าน Gemini ขัดข้อง กรุณาตั้งค่าความลับหลังบ้าน!");
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const handleSaveResult = () => {
    if (!merchant || !amount) return;
    onScanComplete({
      merchant,
      date,
      totalAmount: amount,
      inferredCategory: category,
      tax,
      items,
      isReceipt: true,
      confidence: scanResult?.confidence || 1.0,
      message: scanResult?.message
    });
    // Reset states
    setImagePreview(null);
    setScanResult(null);
    setErrorMsg(null);
  };

  const handleReset = () => {
    setImagePreview(null);
    setScanResult(null);
    setErrorMsg(null);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Sparkles size={18} className="text-amber-500 fill-amber-500" /> สแกนใบเสร็จและใบโอนเงินด้วย AI
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold uppercase">
            Gemini Flash
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          อัปโหลดรูปภาพสลิปธนาคาร ยอดรูดบัตร หรือใบเสร็จ 7-Eleven เพื่อให้ระบบตรวจจับร้านค้า ยอดเงินสุทธิ และแจงเป็นรายการแยกชิ้นอย่างแม่นยำ
        </p>

        {/* Drag and Drop Zone */}
        {!imagePreview && !loading && (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer group relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center transition-all min-h-[220px] ${
              dragActive
                ? "border-emerald-500 bg-emerald-50/20"
                : "border-slate-200 hover:border-emerald-400 hover:bg-slate-50/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-emerald-500 group-hover:bg-emerald-50 transition-all mb-4">
              <Upload size={24} />
            </div>

            <p className="text-xs font-semibold text-slate-700">ลากภาพใบเสร็จหรือภาพแคปหน้าสลิปมาตรงนี้</p>
            <p className="text-[10px] text-slate-400 mt-1 mb-3">หรือกดเลือกไฟล์จากมือถือ / แกลเลอรีรูปภาพ</p>

            <button
              type="button"
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 shadow-sm"
            >
              <Camera size={12} /> ถ่ายภาพ/เลือกรูปสลิป
            </button>
          </div>
        )}

        {/* Loading Steps */}
        {loading && (
          <div className="flex flex-col items-center justify-center border border-slate-100 rounded-2xl p-8 text-center min-h-[220px] bg-slate-50/50">
            <div className="relative mb-5">
              <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
              <Sparkles size={16} className="text-amber-500 absolute -top-1 -right-1 animate-pulse" />
            </div>

            {/* Steps iterator animation */}
            <div className="space-y-3 max-w-[280px]">
              {loaderSteps.map((step, idx) => {
                const isActive = idx === loadingStep;
                const isPassed = idx < loadingStep;
                return (
                  <div
                    key={idx}
                    className={`text-xs text-left font-medium flex items-center gap-2 transition-all duration-300 ${
                      isActive
                        ? "text-slate-800 scale-102 font-semibold"
                        : isPassed
                        ? "text-emerald-500 opacity-80"
                        : "text-slate-400 opacity-50"
                    }`}
                  >
                    {isPassed ? "✅" : isActive ? "⏳" : "○"}
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Error Notification Alert */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-500" />
            <div>{errorMsg}</div>
          </div>
        )}

        {/* Preview & Edit Panel Grid */}
        {imagePreview && scanResult && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            {/* Visual Column */}
            <div className="rounded-xl overflow-hidden border border-slate-100 bg-slate-50 relative flex items-center justify-center max-h-[280px]">
              <img
                src={imagePreview}
                alt="Receipt Scan Target"
                className="object-contain max-h-[250px] w-full"
              />
              <div className="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/80 backdrop-blur-xs text-white text-[8px] font-mono rounded">
                ความเที่ยงตรง: {Math.round(scanResult.confidence * 100)}%
              </div>
            </div>

            {/* Editable Form Column */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-800 border-b border-slate-100 pb-1.5 flex justify-between items-center">
                <span>📝 ตรวจสอบและแก้ไขข้อมูลที่ถอดรหัส</span>
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.25 rounded font-medium">
                  AI ถอดรหัสผ่านระบบเรียบร้อย
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">ร้านค้า / ผู้รับโอน</label>
                <input
                  type="text"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg outline-emerald-500 font-medium text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">ยอดรวม (THB)</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg outline-emerald-500 font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">วันที่ทำธุรกรรม</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg outline-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">ภาษี Vat (ถ้ามี)</label>
                  <input
                    type="number"
                    value={tax}
                    onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg outline-emerald-500 font-mono text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">หมวดหมู่งบประมาณ</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg bg-white outline-emerald-500 font-medium text-slate-600"
                  >
                    {CATEGORIES_EXPENSE.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Parsed individual item list */}
              {items.length > 0 && (
                <div className="bg-slate-50/50 p-2 rounded-lg border border-slate-100 max-h-[80px] overflow-y-auto">
                  <span className="text-[9px] font-semibold text-slate-400 block mb-1">รายการสแกนเดี่ยว:</span>
                  <div className="space-y-1">
                    {items.map((it, i) => (
                      <div key={i} className="flex justify-between text-[9px] text-slate-600 font-mono">
                        <span>{it.name} (x{it.quantity || 1})</span>
                        <span>฿{(it.price * (it.quantity || 1)).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Controls Footer of Preview */}
        {imagePreview && scanResult && !loading && (
          <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={handleReset}
              className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={12} /> สแกนใบอื่นใหม่
            </button>
            <button
              onClick={handleSaveResult}
              className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm hover:shadow active:scale-98"
            >
              <FileCheck size={13} /> ยืนยันบันทึกลงบัญชี <ChevronRight size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
