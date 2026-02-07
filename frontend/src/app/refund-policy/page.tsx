import { Navbar } from '@/components/layout/Navbar';

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <div className="max-w-3xl mx-auto py-16 px-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-8">Refund Policy</h1>
        
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <p className="text-lg text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
            At LofiMaker, we provide a subscription-based service for media processing.
          </p>

          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight">Monthly Subscriptions</h2>
            <p className="text-slate-600 dark:text-slate-400">
              We provide monthly subscription plans. Please note that all payments are <strong>non-refundable</strong>. 
              Once a subscription is active, we do not provide returns for the current billing period.
            </p>
          </div>

          <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-6">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight">Cancellations</h2>
            <p className="text-slate-600 dark:text-slate-400">
              You can cancel your subscription at any time. Upon cancellation, you will continue to have access to Pro features 
              until the end of your current billing cycle. You will <strong>not be charged</strong> for the subsequent month.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
