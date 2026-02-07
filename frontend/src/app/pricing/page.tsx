import { Navbar } from '@/components/layout/Navbar';
import { Check, Zap, Shield, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function PricingPage() {
  const plans = [
    {
      name: "Free",
      price: "$0",
      description: "Perfect for trying out LofiMaker",
      features: ["3 Conversions / month", "Standard Lofi Effects", "Community Support", "Static Images"],
      button: "Start for Free",
      popular: false
    },
    {
      name: "Pro",
      price: "$19",
      description: "For creators who want more",
      features: ["Unlimited Conversions", "Auto-Upload to YouTube", "Advanced Effects (Vinyl, Rain)", "Priority Processing"],
      button: "Upgrade to Pro",
      popular: true
    },
    {
      name: "Agency",
      price: "$49",
      description: "Bulk processing for teams",
      features: ["Batch Processing", "API Access", "Custom Watermarks", "24/7 Support"],
      button: "Contact Sales",
      popular: false
    }
  ];

  return (
    <main className="min-h-screen flex flex-col bg-slate-50/50">
      <Navbar />
      <div className="flex-1 py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-5xl font-black text-slate-900 mb-6 tracking-tight">
              Simple, <span className="text-violet-600">Transparent</span> Pricing
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Choose the plan that fits your creative needs. No hidden fees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {plans.map((plan) => (
              <div 
                key={plan.name}
                className={cn(
                  "relative bg-white p-8 rounded-[2.5rem] border transition-all duration-500 hover:scale-[1.02]",
                  plan.popular ? "border-violet-500 shadow-2xl shadow-violet-100 ring-4 ring-violet-500/5" : "border-slate-100 shadow-xl shadow-slate-200/50"
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-violet-600 text-white px-4 py-1 rounded-full text-xs font-bold tracking-widest uppercase flex items-center gap-1">
                    <Zap className="h-3 w-3 fill-current" /> Most Popular
                  </div>
                )}

                <div className="mb-8">
                  <h3 className="text-2xl font-black text-slate-900 mb-2">{plan.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-slate-900">{plan.price}</span>
                    <span className="text-slate-500 font-medium">/month</span>
                  </div>
                  <p className="text-slate-500 text-sm mt-4 leading-relaxed">{plan.description}</p>
                </div>

                <ul className="space-y-4 mb-10">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-sm font-medium text-slate-600">
                      <div className="bg-violet-100 p-1 rounded-full">
                        <Check className="h-3 w-3 text-violet-600" />
                      </div>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Button 
                  className={cn(
                    "w-full h-12 rounded-2xl font-bold transition-all",
                    plan.popular ? "bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-200" : "bg-slate-900 hover:bg-slate-800"
                  )}
                >
                  {plan.button}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

// Utility import for CN
import { cn } from '@/lib/utils';
