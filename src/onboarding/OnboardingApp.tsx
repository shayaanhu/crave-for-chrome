import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Variants } from 'motion/react';
import { ArrowRight, Gift, Pin, Share2, Sparkles, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/button';

type Step = 'welcome' | 'pin' | 'save' | 'share';

export default function OnboardingApp() {
  const [step, setStep] = useState<Step>('welcome');

  const containerVariants: Variants = {
    hidden: { opacity: 0, y: 15 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 350, damping: 25 },
    },
    exit: { opacity: 0, y: -15, transition: { duration: 0.15 } }
  };

  return (
    <main className="paper-bg flex min-h-screen items-center justify-center text-ink p-6 overflow-hidden">
      <div className="relative w-full max-w-[620px] bg-surface/98 border border-border px-8 py-10 rounded-[28px] shadow-[var(--shadow-pop)] backdrop-blur-sm select-none">
        
        {/* Decorative background glow */}
        <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-accent/5 blur-3xl" />

        <AnimatePresence mode="wait">
          {step === 'welcome' && (
            <motion.div
              key="welcome"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit="exit"
              className="text-center"
            >
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Gift size={32} />
              </div>
              
              <h1 className="wordmark text-[52px] font-bold leading-none text-ink mb-3">Crave</h1>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.25em] text-muted-2 mb-6">Your Wishlist, Everywhere</p>
              
              <p className="text-base text-muted max-w-[420px] mx-auto leading-relaxed mb-8">
                Save products from any website. Share lists with family. Never get a duplicate gift again.
              </p>

              <Button
                variant="primary"
                onClick={() => setStep('pin')}
                className="h-12 px-8 font-bold gap-2 text-sm"
              >
                Let's get started
                <ArrowRight size={16} />
              </Button>
            </motion.div>
          )}

          {step === 'pin' && (
            <motion.div
              key="pin"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit="exit"
              className="text-center"
            >
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Pin size={24} />
              </div>

              <h2 className="font-display text-2xl font-bold text-ink mb-3">Pin Crave for quick access</h2>
              
              <p className="text-sm text-muted max-w-[420px] mx-auto leading-relaxed mb-6">
                Click the Extensions icon in your toolbar, then click the pin icon next to <span className="font-semibold text-accent">Crave</span>.
              </p>

              {/* Pin Visual Simulation */}
              <div className="mx-auto max-w-[280px] bg-surface-subtle border border-border p-4 rounded-xl mb-8 flex flex-col gap-2.5">
                <div className="flex items-center justify-between font-mono text-[11px] border-b border-border/60 pb-2">
                  <span className="text-muted-2">Extensions</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold py-1.5 px-1 bg-surface border border-border rounded-lg shadow-xs">
                  <div className="flex items-center gap-2">
                    <Gift size={15} className="text-accent" />
                    <span className="text-ink">Crave</span>
                  </div>
                  <Pin size={15} className="animate-pulse cursor-pointer text-accent" />
                </div>
              </div>

              <div className="flex justify-center gap-3">
                <Button variant="secondary" onClick={() => setStep('welcome')}>Back</Button>
                <Button variant="primary" onClick={() => setStep('save')} className="gap-2">
                  Continue
                  <ArrowRight size={16} />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'save' && (
            <motion.div
              key="save"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit="exit"
              className="text-center"
            >
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <ShoppingBag size={24} />
              </div>

              <h2 className="font-display text-2xl font-bold text-ink mb-3">Save from any online store</h2>
              
              <p className="text-sm text-muted max-w-[420px] mx-auto leading-relaxed mb-8">
                Whenever you see a product you like on Amazon, H&M, Sephora, or any local shop, simply click the <span className="font-bold text-accent">Crave icon</span> in your toolbar to save it instantly.
              </p>

              <div className="flex justify-center gap-3">
                <Button variant="secondary" onClick={() => setStep('pin')}>Back</Button>
                <Button variant="primary" onClick={() => setStep('share')} className="gap-2">
                  Continue
                  <ArrowRight size={16} />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'share' && (
            <motion.div
              key="share"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit="exit"
              className="text-center"
            >
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Share2 size={24} />
              </div>

              <h2 className="font-display text-2xl font-bold text-ink mb-3">Share & coordinate gifts</h2>
              
              <p className="text-sm text-muted max-w-[420px] mx-auto leading-relaxed mb-8">
                Share your lists with friends and family. They can privately claim items they plan to buy, ensuring zero duplicate gifts while keeping the surprise intact!
              </p>

              <div className="flex justify-center gap-3">
                <Button variant="secondary" onClick={() => setStep('save')}>Back</Button>
                <Button
                  variant="primary"
                  onClick={() => window.close()}
                  className="gap-2"
                >
                  <Sparkles size={16} />
                  Start Tracking!
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
