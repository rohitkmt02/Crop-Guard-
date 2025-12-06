'use client';
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/lib/translations';
import { Camera, Upload, X, Check, AlertCircle, Sprout } from 'lucide-react';

export default function UploadPage() {
  const [mounted, setMounted] = useState(false);
  const t = useTranslation();
  const [image, setImage] = useState(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [crop, setCrop] = useState('Tomato');
  const [customCrop, setCustomCrop] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const inputRef = useRef();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const onPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => setImage({ file, url, dataUrl: reader.result });
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      setCameraError('');
      setCameraReady(false);
      const videoConstraints = {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      };
      if (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) {
        videoConstraints.facingMode = { ideal: 'environment' };
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
      });
      streamRef.current = stream;
      setIsCameraOn(true);
    } catch (err) {
      console.error('[Camera] getUserMedia error:', err);
      setCameraError('Camera access failed. Please allow camera permissions.');
      setIsCameraOn(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setCameraReady(false);
  };

  useEffect(() => {
    if (isCameraOn && streamRef.current && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = streamRef.current;
      video.onloadedmetadata = () => {
        setCameraReady(true);
      };
      video.play().catch(console.warn);
    }
  }, [isCameraOn]);

  const captureFromCamera = () => {
    if (!videoRef.current || !cameraReady) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setImage({ file: null, url: dataUrl, dataUrl });
    stopCamera();
  };

  const analyze = async () => {
    if (!image) {
      alert('Please upload an image first');
      return;
    }

    setAnalyzing(true);
    try {
      const cropToUse = crop === 'Other' ? (customCrop.trim() || 'Other') : crop;
      const response = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: image.dataUrl, crop: cropToUse, symptoms })
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Failed to process');
      }

      const params = new URLSearchParams({
        label: result.label,
        confidence: String(result.confidence),
        crop: cropToUse,
        source: result.source,
        model: result.modelUsed,
        symptoms: symptoms || ''
      });
      window.location.href = `/result?${params.toString()}`;
    } catch (e) {
      setAnalyzing(false);
      alert(`Error: ${e.message}`);
    }
  };

  if (!mounted) return null;

  return (
    <main className="min-h-[calc(100vh-64px)] w-full bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 fade-in-up">
      <div className="max-w-3xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-deep-forest">{t('uploadTitle')}</h1>
          <p className="text-gray-500">{t('howItWorksStep1')}</p>
        </div>

        {/* Image Upload Section */}
        <Card className="overflow-hidden border-2 border-dashed border-gray-300 hover:border-electric-aqua transition-colors">
          <CardContent className="p-0">
            {!image && !isCameraOn && (
              <div className="flex flex-col items-center justify-center p-12 space-y-4 bg-white">
                <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-2">
                  <Camera className="w-8 h-8 text-green-600" />
                </div>
                <div className="flex gap-4">
                  <Button onClick={() => inputRef.current?.click()} variant="outline" className="h-12 px-6">
                    <Upload className="w-4 h-4 mr-2" />
                    {t('uploadPhoto')}
                  </Button>
                  <Button onClick={startCamera} className="h-12 px-6 bg-deep-forest hover:bg-deep-forest/90">
                    <Camera className="w-4 h-4 mr-2" />
                    Open Camera
                  </Button>
                </div>
                <p className="text-xs text-gray-400 mt-4">Supports JPG, PNG, WebP</p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onPick}
                />
              </div>
            )}

            {isCameraOn && (
              <div className="relative bg-black aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 px-4">
                  <Button onClick={stopCamera} variant="secondary" className="bg-white/90 hover:bg-white">
                    <X className="w-5 h-5" />
                  </Button>
                  <Button
                    onClick={captureFromCamera}
                    disabled={!cameraReady}
                    className="bg-white rounded-full w-16 h-16 p-0 border-4 border-gray-300 hover:border-electric-aqua flex items-center justify-center"
                  >
                    <div className="w-12 h-12 bg-red-500 rounded-full" />
                  </Button>
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}

            {image && (
              <div className="relative bg-black aspect-video flex items-center justify-center group">
                <img
                  src={image.url}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                  <Button onClick={() => setImage(null)} variant="destructive">
                    <X className="w-4 h-4 mr-2" />
                    {t('remove')}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Details Section */}
        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-3">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-green-600" />
                {t('selectCrop')}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {['Tomato', 'Potato', 'Wheat', 'Rice', 'Cotton', 'Other'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setCrop(c)}
                    className={`p-2 rounded-lg text-sm font-medium transition-all ${crop === c
                      ? 'bg-deep-forest text-white shadow-md transform scale-105'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                  >
                    {t(c.toLowerCase()) || c}
                  </button>
                ))}
              </div>
              {crop === 'Other' && (
                <Input
                  placeholder="Enter crop name..."
                  value={customCrop}
                  onChange={(e) => setCustomCrop(e.target.value)}
                  className="mt-2"
                />
              )}
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                {t('additionalSymptoms')}
              </label>
              <textarea
                className="w-full min-h-[100px] rounded-lg border border-gray-300 p-3 text-sm focus:border-electric-aqua focus:ring-2 focus:ring-electric-aqua/20 outline-none transition-all"
                placeholder={t('symptomsPlaceholder')}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
            </div>

            <Button
              onClick={analyze}
              disabled={!image || analyzing}
              className="w-full h-14 text-lg bg-deep-forest hover:bg-deep-forest/90 shadow-lg hover:shadow-xl transition-all"
            >
              {analyzing ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{t('processing')}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>{t('getTreatmentAdvice')}</span>
                  <Check className="w-5 h-5" />
                </div>
              )}
            </Button>
          </CardContent>
        </Card>

      </div>
    </main>
  );
}
