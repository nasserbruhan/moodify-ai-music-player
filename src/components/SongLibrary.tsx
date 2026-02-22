import { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, Pause, Trash2, Music as MusicIcon, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-toastify';
import { useAuth, useMusic, Song } from '../App';

export default function SongLibrary() {
  const { token, user } = useAuth();
  const { currentSong, setCurrentSong, isPlaying, setIsPlaying, setPlaylist } = useMusic();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchSongs = async () => {
    try {
      const res = await axios.get('/api/songs', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSongs(res.data);
      setPlaylist(res.data);
    } catch (error) {
      toast.error('Failed to load library');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSongs();
  }, [token]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this song?')) return;
    try {
      await axios.delete(`/api/song/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSongs(songs.filter(s => s.id !== id));
      toast.success('Song deleted');
    } catch (error) {
      toast.error('Failed to delete song');
    }
  };

  const filteredSongs = songs.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.mood_tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="glass rounded-3xl p-6 space-y-6 min-h-[600px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <MusicIcon className="w-5 h-5 text-emerald-500" />
          Your Library
        </h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search songs, artists, moods..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10 w-full sm:w-64 text-sm"
          />
        </div>
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-white/40">Loading your music...</p>
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-white/20">
              <MusicIcon className="w-8 h-8" />
            </div>
            <div>
              <p className="font-medium text-white/60">No songs found</p>
              <p className="text-xs text-white/40">Try uploading your first song or changing your search</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            <AnimatePresence mode="popLayout">
              {filteredSongs.map((song) => (
                <motion.div
                  key={song.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`group flex items-center gap-4 p-3 rounded-2xl transition-all hover:bg-white/5 border border-transparent ${
                    currentSong?.id === song.id ? 'bg-emerald-500/10 border-emerald-500/20' : ''
                  }`}
                >
                  <button
                    onClick={() => {
                      if (currentSong?.id === song.id) {
                        setIsPlaying(!isPlaying);
                      } else {
                        setCurrentSong(song);
                        setIsPlaying(true);
                      }
                    }}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                      currentSong?.id === song.id
                        ? 'bg-emerald-500 text-black'
                        : 'bg-white/5 text-white/60 group-hover:bg-emerald-500 group-hover:text-black'
                    }`}
                  >
                    {currentSong?.id === song.id && isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-1" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold truncate ${currentSong?.id === song.id ? 'text-emerald-400' : ''}`}>
                      {song.title}
                    </h3>
                    <p className="text-xs text-white/40 truncate">{song.artist}</p>
                  </div>

                  <div className="hidden md:block px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                    {song.mood_tag}
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {user?.id === song.uploaded_by && (
                      <button
                        onClick={() => handleDelete(song.id)}
                        className="p-2 hover:bg-red-500/20 text-white/40 hover:text-red-500 rounded-lg transition-all"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
