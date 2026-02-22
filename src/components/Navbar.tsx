import { Link } from 'react-router-dom';
import { Music, LogOut, User, Upload } from 'lucide-react';
import { useAuth } from '../App';
import { useState } from 'react';
import UploadModal from './UploadModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5 h-16">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-emerald-500 font-bold text-xl">
          <Music className="w-6 h-6" />
          <span>MoodTune AI</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-6">
            <button
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 text-sm font-medium hover:text-emerald-400 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Upload</span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <div className="flex flex-col items-end">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-[10px] text-white/40 uppercase tracking-wider">Premium</span>
              </div>
              <button
                onClick={logout}
                className="p-2 hover:bg-white/5 rounded-full text-white/60 hover:text-white transition-all"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium hover:text-emerald-400 transition-colors">
              Login
            </Link>
            <Link to="/register" className="btn-primary py-1.5 px-4 text-sm">
              Sign Up
            </Link>
          </div>
        )}
      </div>
      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </nav>
  );
}
