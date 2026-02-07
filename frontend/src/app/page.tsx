import { Navbar } from '@/components/layout/Navbar';
import JobCreationFlow from '@/components/JobCreationFlow';
import { Sparkles, Music, Youtube, Zap, Shield, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col selection:bg-violet-100 selection:text-violet-900">
      <Navbar />
      
      {/* Hero Section with subtle background pattern */}
      <div className="flex-1 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] bg-slate-50/50">
        <div className="max-w-4xl mx-auto py-16 md:py-24 px-4">
          
          <div className="text-center mb-16 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-sm border border-slate-100 text-xs font-black uppercase tracking-widest text-violet-600 animate-bounce">
              <Sparkles className="h-4 w-4" /> 
              V1.0 is Live
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter leading-[0.9]">
              Chill Beats <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-fuchsia-600 italic">
                Simplified.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-slate-500 max-w-xl mx-auto font-medium leading-relaxed">
              The world's fastest way to create aesthetic lofi videos. 
              Paste a link, pick a vibe, and let the engine do the rest.
            </p>
          </div>
          
          <JobCreationFlow />

          {/* Features Grid - Polish Layer */}
          <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/50 p-8 rounded-[2.5rem] border border-slate-100/50 hover:bg-white transition-all duration-500 group">
              <div className="bg-violet-100 p-4 rounded-2xl w-fit mb-6 group-hover:rotate-6 transition-transform">
                <Music className="h-6 w-6 text-violet-600" />
              </div>
              <h3 className="font-black text-xl text-slate-900 mb-2">High Fidelity</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Our audio engine preserves clarity while adding that classic analog lofi warmth.
              </p>
            </div>

            <div className="bg-white/50 p-8 rounded-[2.5rem] border border-slate-100/50 hover:bg-white transition-all duration-500 group">
              <div className="bg-fuchsia-100 p-4 rounded-2xl w-fit mb-6 group-hover:-rotate-6 transition-transform">
                <Youtube className="h-6 w-6 text-fuchsia-600" />
              </div>
              <h3 className="font-black text-xl text-slate-900 mb-2">Auto Upload</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Connect your channel and post directly. No manual metadata entry required.
              </p>
            </div>

            <div className="bg-white/50 p-8 rounded-[2.5rem] border border-slate-100/50 hover:bg-white transition-all duration-500 group">
              <div className="bg-slate-900 p-4 rounded-2xl w-fit mb-6 group-hover:rotate-6 transition-transform">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-black text-xl text-slate-900 mb-2">Instant Render</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Cloud-accelerated rendering means your video is ready in under a minute.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      <footer className="py-12 border-t bg-white">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="flex items-center gap-2">
              <div className="bg-slate-900 p-1.5 rounded-lg">
                <Music className="text-white h-4 w-4" />
              </div>
              <span className="font-black text-lg tracking-tight">LofiMaker</span>
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">© 2024 Chill Tech Industries</p>
          </div>
          
          <div className="flex items-center gap-8 text-xs font-black text-slate-400 uppercase tracking-widest">
            <a href="#" className="hover:text-violet-600 transition-colors">Privacy</a>
            <a href="#" className="hover:text-violet-600 transition-colors">Terms</a>
            <a href="#" className="hover:text-violet-600 transition-colors">Support</a>
            <a href="#" className="hover:text-violet-600 transition-colors">API</a>
          </div>

          <div className="flex items-center gap-2 text-slate-300">
            <span className="text-[10px] font-black uppercase tracking-tighter">Made with</span>
            <Heart className="h-4 w-4 fill-red-400 text-red-400" />
          </div>
        </div>
      </footer>
    </main>
  );
}
