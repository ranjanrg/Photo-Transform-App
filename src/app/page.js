"use client";

import { useState, useRef, useCallback } from "react";

const PROMPTS = [
  { id: "solo", label: "SOLO", icon: "👤" },
  { id: "family-friends", label: "Family & Friends", icon: "👨‍👩‍👧‍👦" },
];

export default function Home() {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [transformedImage, setTransformedImage] = useState(null);
  const [selectedPrompt, setSelectedPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const openCamera = useCallback(async () => {
    try {
      setIsCameraOpen(true);
      setCapturedImage(null);
      setSelectedPrompt("");
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      
      streamRef.current = stream;
      
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (error) {
      console.error("Camera access denied:", error);
      alert("Could not access camera. Please allow camera permissions.");
      setIsCameraOpen(false);
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);
      
      const imageData = canvas.toDataURL("image/jpeg", 0.9);
      setCapturedImage(imageData);
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      setIsCameraOpen(false);
    }
  }, []);

  const handlePromptSelect = async (promptId) => {
    setSelectedPrompt(promptId);
    setIsProcessing(true);

    try {
      const response = await fetch("/api/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: capturedImage,
          type: promptId,
        }),
      });

      if (!response.ok) throw new Error("Transformation failed");

      const data = await response.json();
      setTransformedImage(data.image);
      setIsDemo(data.isDemo || false);
    } catch (error) {
      console.error("Error:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleShare = () => {
    if (!phoneNumber.trim()) {
      alert("Please enter a phone number");
      return;
    }
    
    // Download image
    const link = document.createElement('a');
    link.href = transformedImage;
    link.download = 'sketch.jpg';
    link.click();
    
    // Open WhatsApp
    const cleanNumber = phoneNumber.replace(/[\s\-\(\)]/g, '');
    const message = encodeURIComponent("Here is your pencil sketch! 🎨");
    window.open(`https://wa.me/${cleanNumber}?text=${message}`, '_blank');
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center grid-bg px-6">
      {/* 1. Landing State */}
      {!isCameraOpen && !capturedImage && !transformedImage && (
        <div className="text-center fade-in">
          <h1 className="text-3xl font-bold mb-8 tracking-tight">Pencil Sketch</h1>
          <button onClick={openCamera} className="camera-btn mx-auto">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            Open Camera
          </button>
        </div>
      )}

      {/* 2. Camera State */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <video ref={videoRef} autoPlay playsInline muted className="flex-1 object-cover" />
          <div className="h-32 flex items-center justify-center bg-black/40 backdrop-blur-md">
            <button onClick={capturePhoto} className="capture-btn" />
          </div>
        </div>
      )}

      {/* 3. Selection State */}
      {capturedImage && !transformedImage && (
        <div className="w-full max-w-md flex flex-col items-center gap-8 fade-in">
          {!isProcessing ? (
            <>
              <button onClick={openCamera} className="btn-secondary">Retake Photo</button>
              <div className="image-preview w-full">
                <img src={capturedImage} alt="Preview" className="w-full rounded-xl" />
              </div>
              <div className="w-full">
                <p className="text-center text-sm text-gray-400 mb-4 uppercase tracking-widest font-semibold">Style</p>
                <div className="flex gap-4 justify-center">
                  {PROMPTS.map((p) => (
                    <button 
                      key={p.id} 
                      onClick={() => handlePromptSelect(p.id)}
                      className={`prompt-btn ${selectedPrompt === p.id ? 'prompt-btn-active' : ''}`}
                    >
                      <span className="text-2xl">{p.icon}</span>
                      <span className="text-sm font-medium">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-6 py-12">
              <div className="loader" />
              <p className="text-lg font-medium animate-pulse">Creating your sketch...</p>
            </div>
          )}
        </div>
      )}

      {/* 4. Result State */}
      {transformedImage && (
        <div className="w-full max-w-md flex flex-col items-center gap-6 fade-in">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-1">Your Masterpiece</h2>
            {isDemo && <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-tighter">Demo</span>}
          </div>
          
          <div className="image-preview w-full">
            <img 
              src={transformedImage} 
              alt="Result" 
              className={`w-full rounded-xl ${isDemo ? 'sketch-filter' : ''}`} 
            />
          </div>

          <div className="w-full flex flex-col gap-4">
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Enter phone number"
              className="minimal-input"
            />
            <button onClick={handleShare} className="whatsapp-btn">
              Share via WhatsApp
            </button>
            <button 
              onClick={() => {
                setCapturedImage(null);
                setTransformedImage(null);
                setSelectedPrompt("");
                setPhoneNumber("");
                openCamera();
              }} 
              className="btn-secondary mt-2"
            >
              Start Over
            </button>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </main>
  );
}
