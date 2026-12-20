import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Phone, MapPin, Plus, X, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import api, { getApiError } from '../../api/client';

const TOPICS = ['A booking', 'My account', 'Joining as a pro'];

const FAQS = [
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. Open the booking from your dashboard and choose Cancel booking any time before the professional starts the job.',
  },
  {
    q: 'How are providers approved?',
    a: 'Every new provider submits their experience, service areas, and category details. Our admin team verifies and approves profiles before they appear in public search.',
  },
  {
    q: 'When do I pay?',
    a: 'ServeEase V1 uses Pay after service. You settle directly with the professional only once your visit is marked Completed.',
  },
  {
    q: 'Can I book more than one service at once?',
    a: 'Each booking covers one service and one fixed appointment slot so professionals can arrive prepared with the right tools.',
  },
];

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.string().trim().email('Please enter a valid email address'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export function ContactPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [topic, setTopic] = useState('A booking');
  const [submitState, setSubmitState] = useState({ status: 'idle', message: '' });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', message: '' },
  });

  const onSubmit = async (values) => {
    setSubmitState({ status: 'idle', message: '' });
    try {
      const res = await api.post('/contact', { ...values, topic });
      setSubmitState({
        status: 'success',
        message: res.data?.message || 'Message sent! Our team will get back to you soon.',
      });
      reset();
    } catch (err) {
      setSubmitState({
        status: 'error',
        message: getApiError(err, 'Could not send your message. Please try again.'),
      });
    }
  };

  return (
    <PublicLayout hideFooter>
      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
        {/* LEFT SECTION — Dark Navy matching screenshot */}
        <section className="bg-navy px-6 py-12 text-white sm:px-10 lg:px-16 lg:py-16 flex flex-col justify-between">
          <div className="mx-auto w-full max-w-lg lg:mx-0">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Talk to a person.</h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300/90 max-w-md">
              Questions about a visit, your account or joining as a professional.
            </p>

            <div className="mt-10 space-y-5 text-sm font-medium text-slate-100">
              <div className="flex items-center gap-3.5">
                <Mail className="h-5 w-5 text-cyanaccent shrink-0" />
                <span>hello@serveease.example</span>
              </div>
              <div className="flex items-center gap-3.5">
                <Phone className="h-5 w-5 text-cyanaccent shrink-0" />
                <span>+91 80000 00000</span>
              </div>
              <div className="flex items-center gap-3.5">
                <MapPin className="h-5 w-5 text-cyanaccent shrink-0" />
                <span>Indiranagar, Bengaluru</span>
              </div>
            </div>

            <div className="mt-12 border-t border-white/10 pt-2">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-white transition hover:text-cyanaccent"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <X className="h-4 w-4 shrink-0 text-cyanaccent" />
                      ) : (
                        <Plus className="h-4 w-4 shrink-0 text-cyanaccent" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pb-5 pr-8 text-sm leading-relaxed text-slate-300/90">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT SECTION — Light Form matching screenshot */}
        <section className="bg-surface-bg px-6 py-12 sm:px-10 lg:px-16 lg:py-16">
          <div className="mx-auto w-full max-w-lg lg:mx-0">
            <h2 className="text-2xl font-bold text-navy">Send a message</h2>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-navy">
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  {...register('name')}
                  className="input-field py-3"
                  placeholder="Enter your full name"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
              </div>

              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-navy">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  {...register('email')}
                  className="input-field py-3"
                  placeholder="you@example.com"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-navy">This is about</span>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((item) => {
                    const selected = topic === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTopic(item)}
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                          selected
                            ? 'bg-navy text-white shadow-sm'
                            : 'bg-transparent text-ink-secondary hover:bg-white hover:text-navy'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-navy">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  {...register('message')}
                  className="input-field resize-y py-3"
                  placeholder="Tell us how we can help..."
                />
                {errors.message && <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>}
              </div>

              {submitState.status === 'success' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{submitState.message}</span>
                </div>
              )}

              {submitState.status === 'error' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{submitState.message}</span>
                </div>
              )}

              <button type="submit" disabled={isSubmitting} className="btn-primary px-6 py-3">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    Send message <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
