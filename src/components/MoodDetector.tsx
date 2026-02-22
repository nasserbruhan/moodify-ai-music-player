import { useState, useRef, useEffect } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth, useMusic, Song } from '../App';

const MOOD_MAP: Record<string, string> = {
  happy: 'happy',
  sad: 'sad',
  neutral: 'neutral',
  angry: 'angry',
  surprised: 'surprised',
  fearful: 'relaxed', // Mapping fearful to relaxed for music purposes
  disgusted: 'angry'
};

export default function MoodDetector() {
  const { token } = useAuth();
  const { setPlaylist, setCurrentSong, setIsPlaying } = useMusic();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedMood, setDetectedMood] = useState<string | null>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        // Using a CDN for models since we can't easily host them locally without manual upload
        const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
      } catch (error) {
        console.error('Error loading face-api models:', error);
        toast.error('Failed to load AI models');
      }
    };
    loadModels();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraOn(true);
      }
    } catch (error) {
      toast.error('Camera access denied');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraOn(false);
    }
  };

  const detectMood = async () => {
    if (!videoRef.current || !modelsLoaded) return;

    setIsDetecting(true);
    try {
      const detections = await faceapi.detectSingleFace(
        videoRef.current,
        new faceapi.TinyFaceDetectorOptions()
      ).withFaceExpressions();

      if (detections) {
        const expressions = detections.expressions;
        const topExpression = Object.entries(expressions).reduce((a, b) => a[1] > b[1] ? a : b)[0];
        const mood = MOOD_MAP[topExpression] || 'neutral';
        setDetectedMood(mood);
        fetchSongsByMood(mood);
      } else {
        toast.warn('No face detected. Try adjusting your position.');
      }
    } catch (error) {
      console.error('Detection error:', error);
      toast.error('Mood detection failed');
    } finally {
      setIsDetecting(false);
    }
  };

  const fetchSongsByMood = async (mood: string) => {
    try {
      const res = await axios.get(`/api/songs-by-mood/${mood}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const songs: Song[] = res.data;
      setPlaylist(songs);
      if (songs.length > 0) {
        setCurrentSong(songs[0]);
        setIsPlaying(true);
        toast.success(`Found ${songs.length} songs for your ${mood} mood!`);
      } else {
        toast.info(`No songs found for ${mood} mood. Try uploading some!`);
      }
    } catch (error) {
      toast.error('Failed to fetch recommendations');
    }
  };

  return (
    <div className="glass rounded-3xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-500" />
          Mood Detection
        </h2>
        {isCameraOn && (
          <button onClick={stopCamera} className="text-xs text-white/40 hover:text-white transition-colors">
            Turn Off
          </button>
        )}
      </div>

      <div className="relative aspect-video bg-black/40 rounded-2xl overflow-hidden border border-white/5 group">
        {!isCameraOn ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <Camera className="w-8 h-8" />
            </div>
            <p className="text-sm text-white/60">Camera is off</p>
            <button onClick={startCamera} className="btn-primary py-2 px-6">
              Enable Camera
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
          </>
        )}

        <AnimatePresence>
          {isDetecting && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-3">
                <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
                <span className="text-sm font-medium">Analyzing expressions...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-4">
        {isCameraOn && (
          <button
            onClick={detectMood}
            disabled={isDetecting || !modelsLoaded}
            className="w-full btn-primary flex items-center justify-center gap-2 py-3"
          >
            {isDetecting ? 'Detecting...' : 'Scan My Mood'}
          </button>
        )}

        {detectedMood && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between"
          >
            <div>
              <p className="text-xs text-emerald-500/60 uppercase font-bold tracking-widest">Current Mood</p>
              <p className="text-lg font-bold capitalize text-emerald-400">{detectedMood}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
              <Sparkles className="w-5 h-5" />
            </div>
          </motion.div>
        )}

        {!modelsLoaded && (
          <div className="flex items-center gap-2 text-xs text-white/40 justify-center">
            <AlertCircle className="w-3 h-3" />
            <span>Loading AI models...</span>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5">
        <p className="text-xs text-white/40 mb-3">Manual Selection Fallback</p>
        <div className="grid grid-cols-3 gap-2">
          {['happy', 'sad', 'neutral', 'angry', 'surprised', 'relaxed'].map((mood) => (
            <button
              key={mood}
              onClick={() => {
                setDetectedMood(mood);
                fetchSongsByMood(mood);
              }}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-bold uppercase tracking-wider transition-all border border-white/5"
            >
              {mood}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
