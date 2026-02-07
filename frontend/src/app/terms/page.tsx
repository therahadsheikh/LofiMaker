import { Navbar } from '@/components/layout/Navbar';

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <div className="max-w-3xl mx-auto py-16 px-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-8">Terms & Conditions</h1>
        
        <div className="prose prose-slate dark:prose-invert max-w-none space-y-6 text-slate-600 dark:text-slate-400 font-medium">
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">1. Acceptance of Terms</h2>
            <p>By accessing LofiMaker, you agree to be bound by these terms. Our service allows you to transform YouTube content for personal or commercial use, provided you have the rights to the original media.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">2. Age Requirement</h2>
            <p>You must be at least 18 years of age to use this service and connect your YouTube channel.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">3. User Responsibilities</h2>
            <p>Users are responsible for the content they generate and upload. LofiMaker does not claim ownership of user-uploaded images or processed audio.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">4. Automated Content</h2>
            <p>Our system uses automated tools (FFmpeg, yt-dlp) to process media. We do not guarantee 100% uptime or specific output quality for every source video.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
