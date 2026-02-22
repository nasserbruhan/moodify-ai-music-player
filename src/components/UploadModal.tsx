import React, { useState } from 'react';
import { X, Upload, Music, User, Tag, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../App';

interface UploadModalProps {
  onClose: () => void;
}

export default function UploadModal({ onClose }: UploadModalProps) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    moodTag: 'neutral',
  });
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error('Please select an audio file');

    setLoading(true);
    const data = new FormData();
    data.append('title', formData.title);
    data.append('artist', formData.artist);
    data.append('moodTag', formData.moodTag);
    data.append('audio', file);

    try {
      await axios.post('/api/upload-song', data, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(percentCompleted);
        },
      });
      toast.success('Song uploaded successfully!');
      onClose();
      window.location.reload(); // Simple way to refresh library
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative bg-[#121212] border border-white/10 rounded-3xl w-full max-w-md overflow-hidden"
      >
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-500" />
            Upload Song
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
              <Music className="w-3 h-3" /> Song Title
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Midnight City"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input-field w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
              <User className="w-3 h-3" /> Artist Name
            </label>
            <input
              required
              type="text"
              placeholder="e.g. M83"
              value={formData.artist}
              onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
              className="input-field w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
              <Tag className="w-3 h-3" /> Mood Tag
            </label>
            <select
              value={formData.moodTag}
              onChange={(e) => setFormData({ ...formData, moodTag: e.target.value })}
              className="input-field w-full appearance-none cursor-pointer"
            >
              <option value="happy">Happy</option>
              <option value="sad">Sad</option>
              <option value="neutral">Neutral</option>
              <option value="angry">Angry</option>
              <option value="surprised">Surprised</option>
              <option value="relaxed">Relaxed</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
              <Upload className="w-3 h-3" /> Audio File
            </label>
            <div className="relative group">
              <input
                required
                type="file"
                accept="audio/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="border-2 border-dashed border-white/10 rounded-2xl p-8 flex flex-col items-center justify-center gap-2 transition-all group-hover:border-emerald-500/50 group-hover:bg-emerald-500/5">
                <Music className={`w-8 h-8 ${file ? 'text-emerald-500' : 'text-white/20'}`} />
                <p className="text-sm font-medium text-white/60">
                  {file ? file.name : 'Click or drag audio file'}
                </p>
                <p className="text-[10px] text-white/40">MP3, WAV, OGG (Max 10MB)</p>
              </div>
            </div>
          </div>

          {loading && (
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-bold text-white/40 uppercase">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>
          )}

          <button
            disabled={loading}
            type="submit"
            className="w-full btn-primary py-3 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              'Upload Song'
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
