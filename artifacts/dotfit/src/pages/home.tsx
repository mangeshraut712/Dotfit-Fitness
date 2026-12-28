import { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  MapPin,
  Phone,
  Mail,
  Instagram,
  Facebook,
  Clock,
  Check,
  Menu,
  X,
  ArrowRight,
  Star,
  MessageCircle,
  Linkedin,
  ChevronDown,
  Shield,
  Users,
  Trophy,
  Activity,
  Zap,
  HeartPulse,
  Timer,
  Dumbbell,
  ExternalLink,
  Flame,
  Wind,
  Brain,
  Apple,
  CalendarCheck,
  ChevronRight,
  Target,
  Sparkles,
  BookOpen,
  BarChart2,
  Heart,
  Bike,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ChatWidget from "@/components/ChatWidget";
import { computeBmi, type BmiResult } from "@/lib/bmi";
import { bmiScaleGradient, bmiScalePercent } from "@/lib/bmi-scale";
import { contactApiErrorMessage, confirmsContact, whatsappFollowUpUrl, whatsappHandoffUrl, whatsappInquiryUrl } from "@/lib/contact-handoff";
import { getDailyBanner, getGymStatus } from "@/lib/gym-hours";
import { applyPageMeta, HOME_PAGE_META } from "@/lib/page-meta";
import { BASE_URL, assetUrl, pageUrl } from "@/lib/paths";
import { CONTACT_PLANS, contactSubmissionSchema } from "@workspace/api-zod";

// Keep the catch-all last so End still reaches General Inquiry.
const inquiryOptions = [
  ...CONTACT_PLANS.filter((plan) => plan !== "General Inquiry"),
  "General Inquiry",
];

/* ─── Animated count-up hook ────────────────────────────────────────────── */
function useCountUp(target: number, duration = 1800) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let intervalId: ReturnType<typeof setInterval> | undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const step = target / (duration / 16);
          let cur = 0;
          intervalId = setInterval(() => {
            cur += step;
            if (cur >= target) {
              setCount(target);
              if (intervalId) clearInterval(intervalId);
            } else setCount(Math.floor(cur));
          }, 16);
        }
      },
      { threshold: 0.5 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (intervalId) clearInterval(intervalId);
    };
  }, [target, duration]);
  return { count, ref };
}

/* ─── FAQ accordion ─────────────────────────────────────────────────────── */
function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 overflow-hidden bg-white">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={`faq-answer-${question.slice(0, 20).replace(/\s/g, "-")}`}
        className="w-full flex items-center justify-between px-6 py-5 text-left font-display font-bold uppercase tracking-wider text-gray-900 hover:text-primary transition-colors"
      >
        <span>{question}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-5 h-5 shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-primary" : "text-gray-600"}`}
        />
      </button>
      <div
        id={`faq-answer-${question.slice(0, 20).replace(/\s/g, "-")}`}
        role="region"
        aria-label={question}
        aria-hidden={!open}
        style={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          transition: "grid-template-rows 0.35s ease",
        }}
      >
        <div className="overflow-hidden">
          <div className="px-6 pb-5 text-gray-600 font-medium text-sm leading-relaxed border-t border-gray-100 pt-4">
            {answer}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Staff card ─────────────────────────────────────────────────────────── */
function StaffCard({
  name,
  role,
  img,
  cert,
}: {
  name: string;
  role: string;
  img: string;
  cert?: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
      className="group text-center cursor-default"
    >
      <div className="relative aspect-[3/4] overflow-hidden mb-3 bg-gray-100 border-2 border-gray-100 group-hover:border-primary transition-colors duration-300">
        <img
          src={img}
          alt={`${name} — Dotfit Fitness trainer`}
          loading="lazy"
          decoding="async"
          width={300}
          height={400}
          className="w-full h-full object-cover filter grayscale group-hover:grayscale-0 transition-all duration-500 scale-105 group-hover:scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="absolute inset-0 flex flex-col justify-end p-4 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
          {cert && (
            <span className="self-start text-[10px] font-black uppercase tracking-widest bg-primary text-white px-2 py-1 mb-1">
              {cert}
            </span>
          )}
          <span className="text-white font-black text-sm uppercase tracking-wider">
            {name}
          </span>
          <span className="text-primary text-[10px] uppercase tracking-widest font-bold">
            {role}
          </span>
        </div>
      </div>
      <h4 className="text-base font-display font-black uppercase tracking-wider text-gray-900 group-hover:text-primary transition-colors">
        {name}
      </h4>
      <p className="text-primary text-xs uppercase tracking-widest font-bold mt-0.5">
        {role}
      </p>
    </motion.div>
  );
}

/* ─── Stat box with count-up ─────────────────────────────────────────────── */
function StatBox({
  value,
  suffix,
  label,
  icon,
}: {
  value: number;
  suffix: string;
  label: string;
  icon: React.ReactNode;
}) {
  const { count, ref } = useCountUp(value);
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -4, borderColor: "hsl(82,60%,45%)" }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="text-center p-8 bg-white border-2 border-gray-100 relative overflow-hidden group"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative flex justify-center mb-4">{icon}</div>
      <div className="relative text-4xl md:text-5xl font-display font-black text-gray-900 mb-1 tracking-tight">
        {count}
        {suffix}
      </div>
      <div className="relative text-xs text-gray-600 uppercase tracking-widest font-bold">
        {label}
      </div>
    </motion.div>
  );
}

/* ─── BMI Calculator ─────────────────────────────────────────────────────── */
function BmiCalculator({ onBook, bookingDisabled }: {
  onBook: (plan: string, keyboardJump: boolean) => void;
  bookingDisabled: boolean;
}) {
  const [weight, setWeight] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [result, setResult] = useState<BmiResult | null>(null);
  const [error, setError] = useState("");

  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = resultHeading.current;
    if (!result || !heading) return;
    heading.focus({ preventScroll: true });
    // Let the browser finish scrolling the submitted field before centering the result.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === heading) {
        heading.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [result]);

  const clearCalculation = () => {
    setResult(null);
    setError("");
  };

  const calculate = () => {
    const outcome = computeBmi({
      weightKg: weight,
      heightCm,
      ageYears: age,
      gender,
    });
    if (!outcome.ok) {
      setResult(null);
      setError(outcome.error);
      return;
    }
    setError("");
    setResult(outcome.result);
  };

  const bmiPercent = result ? bmiScalePercent(result.bmi) : 0;

  return (
    <div className="bg-white border-2 border-gray-100 p-[min(5vw,2rem)] md:p-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div>
          <span className="text-primary font-black text-xs uppercase tracking-widest">
            Free Trial
          </span>
          <h3 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tighter text-gray-900 mt-2 mb-3">
            Check Your <span className="text-primary">BMI</span>
          </h3>
          <p className="text-gray-500 font-medium text-sm mb-6 leading-relaxed">
            Get your BMI, ideal weight range, daily calorie needs, and a
            personalised Dotfit program — instantly.
          </p>

          <form
            noValidate
            onChange={clearCalculation}
            onSubmit={(event) => {
              event.preventDefault();
              calculate();
            }}
          >
          <div
            className="flex gap-3 mb-4"
            role="group"
            aria-label="Select gender"
          >
            {(["male", "female"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  if (g !== gender) clearCalculation();
                  setGender(g);
                }}
                aria-pressed={gender === g}
                aria-label={g === "male" ? "Male" : "Female"}
                className={`flex-1 h-10 font-black uppercase tracking-widest text-xs border-2 transition-all ${gender === g ? "bg-primary text-white border-primary" : "bg-white text-gray-500 border-gray-200 hover:border-primary"}`}
              >
                {g === "male" ? "♂ Male" : "♀ Female"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div>
              <label
                htmlFor="bmi-weight"
                className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1 block"
              >
                Weight (kg)
              </label>
              <input
                id="bmi-weight"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                type="number"
                placeholder="75"
                min={1}
                max={300}
                className="w-full h-12 border-2 border-gray-200 focus:border-primary outline-none px-3 text-gray-900 font-bold text-sm transition-colors"
              />
            </div>
            <div>
              <label
                htmlFor="bmi-height"
                className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1 block"
              >
                Height (cm)
              </label>
              <input
                id="bmi-height"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                type="number"
                placeholder="170"
                min={50}
                max={250}
                className="w-full h-12 border-2 border-gray-200 focus:border-primary outline-none px-3 text-gray-900 font-bold text-sm transition-colors"
              />
            </div>
            <div>
              <label
                htmlFor="bmi-age"
                className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1 block"
              >
                Age
              </label>
              <input
                id="bmi-age"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                type="number"
                placeholder="25"
                min={10}
                max={100}
                className="w-full h-12 border-2 border-gray-200 focus:border-primary outline-none px-3 text-gray-900 font-bold text-sm transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-sm transition-colors"
          >
            Calculate My BMI
          </button>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {error}
            </p>
          ) : null}
          </form>

          <div className="mt-6 border-t border-gray-100 pt-5">
            <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-3">
              BMI Scale Reference
            </div>
            <div
              aria-hidden="true"
              className="relative h-3 rounded-full overflow-hidden mb-2"
              style={{
                background: bmiScaleGradient(),
              }}
            >
              {result && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-2 border-gray-800 rounded-full shadow"
                  style={{ left: `calc(${bmiPercent}% - 6px)` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-gray-600">
              <span>Underweight</span>
              <span>Normal</span>
              <span>Overweight</span>
              <span>Obese</span>
            </div>
          </div>
        </div>

        <div>
          {!result ? (
            <div className="border-2 border-dashed border-gray-200 p-10 text-center h-full flex flex-col items-center justify-center min-h-[300px]">
              <BarChart2 className="w-12 h-12 text-gray-200 mx-auto mb-4" />
              <p className="text-gray-600 font-medium text-sm mb-2">
                Your full health analysis appears here
              </p>
              <p className="text-gray-600 text-xs font-medium">
                BMI · Ideal Weight · Calories · Body Fat %
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-3 [overflow-wrap:anywhere]"
            >
              <div className="border-2 border-primary/30 bg-[#f8fbf3] p-[min(4vw,1.5rem)]">
                <div className="flex flex-wrap items-end gap-3 mb-1">
                  <h3 ref={resultHeading} tabIndex={-1} className="text-6xl font-display font-black text-gray-900">
                    <span className="sr-only">BMI result: </span>{result.bmi}
                  </h3>
                  <div
                    className={`text-lg font-display font-black uppercase tracking-wider pb-1 ${result.color}`}
                  >
                    {result.category}
                  </div>
                </div>
                <p className="text-gray-600 font-medium text-sm leading-relaxed">
                  {result.tip}
                </p>
              </div>

              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
                <div className="bg-white border-2 border-gray-100 p-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
                    Ideal Weight Range
                  </div>
                  <div className="text-lg font-display font-black text-gray-900">
                    {result.idealMin}–{result.idealMax} kg
                  </div>
                  <div className="text-xs text-gray-600 font-medium mt-0.5">
                    Hamwi Formula
                  </div>
                </div>
                <div className="bg-white border-2 border-gray-100 p-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
                    Est. Body Fat
                  </div>
                  <div className="text-lg font-display font-black text-gray-900">
                    {result.bodyFat}%
                  </div>
                  <div className="text-xs text-gray-600 font-medium mt-0.5">
                    BMI-based estimate
                  </div>
                </div>
                <div className="bg-white border-2 border-gray-100 p-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
                    Basal Metabolic Rate
                  </div>
                  <div className="text-lg font-display font-black text-gray-900">
                    {result.bmr} kcal
                  </div>
                  <div className="text-xs text-gray-600 font-medium mt-0.5">
                    Calories at rest/day
                  </div>
                </div>
                <div className="bg-white border-2 border-gray-100 p-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
                    Daily Calorie Need
                  </div>
                  <div className="text-lg font-display font-black text-gray-900">
                    {result.tdee} kcal
                  </div>
                  <div className="text-xs text-gray-600 font-medium mt-0.5">
                    Light activity TDEE
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-primary/20 p-4">
                <div className="text-xs text-gray-600 uppercase tracking-widest font-bold mb-1">
                  Recommended Dotfit Plan
                </div>
                <div className="text-xl font-display font-black text-gray-900 mb-3">
                  {result.plan} Membership
                </div>
                <button
                  disabled={bookingDisabled}
                  onClick={(event) => onBook(result.plan, event.detail === 0)}
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  Book Free Trial <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Offer Popup ────────────────────────────────────────────────────────── */
function OfferPopup({
  dialogRef,
  onClose,
  onBook,
  bookingDisabled,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onClose: () => void;
  onBook: () => void;
  bookingDisabled: boolean;
}) {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, [dialogRef]);

  return (
    <motion.dialog
      ref={dialogRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      aria-labelledby="offer-title"
      onKeyDown={(event) => {
        // Let the native dialog dismiss itself without closing the panel behind it.
        if (event.key === "Escape") event.stopPropagation();
      }}
      className="fixed inset-0 m-0 open:flex h-dvh max-h-none w-full max-w-none flex-col items-center overflow-y-auto overscroll-contain bg-black/75 p-4 backdrop-blur-sm backdrop:bg-transparent"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onClick={() => dialogRef.current?.close()}
    >
      <motion.div
        initial={{ scale: 0.92, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-sm shrink-0 bg-white"
      >
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close special offer"
          className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center text-gray-600 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="bg-primary px-8 py-7 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 text-white text-[10px] font-black uppercase tracking-widest mb-3">
            <Sparkles className="w-3 h-3" /> Special Offer
          </div>
          <h3 id="offer-title" className="text-3xl font-display font-black uppercase tracking-tighter text-white leading-tight">
            Your First
            <br />
            Session Is Free
          </h3>
        </div>
        <div className="p-8">
          <p className="text-gray-500 font-medium text-sm leading-relaxed mb-5">
            Walk in, meet our K11-certified trainers, and experience the full
            5th-floor facility — completely free. No payment, no commitment.
          </p>
          <div className="bg-[#f8fbf3] border-2 border-primary/20 p-4 mb-5 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-black text-primary uppercase tracking-widest mb-0.5">
                Annual Membership
              </div>
              <div className="text-3xl font-display font-black text-gray-900">
                ₹10,000
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest line-through mb-0.5">
                ₹12,000
              </div>
              <div className="text-xs font-black text-green-600 uppercase tracking-widest">
                Save ₹2,000
              </div>
            </div>
          </div>
          <button
            disabled={bookingDisabled}
            onClick={onBook}
            className="w-full h-13 py-4 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-sm mb-3 transition-colors flex items-center justify-center gap-2"
          >
            Book My Free Trial <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => dialogRef.current?.close()}
            className="w-full text-xs text-gray-600 hover:text-gray-900 font-medium transition-colors py-1"
          >
            No thanks
          </button>
        </div>
      </motion.div>
    </motion.dialog>
  );
}

/* ─── Gym open/closed status (IST) ──────────────────────────────────────── */
function gymHoursAt(now: Date) {
  return { dailyLabel: getDailyBanner(now), gymStatus: getGymStatus(now) };
}

function useGymHours() {
  const [hours, setHours] = useState(() => gymHoursAt(new Date()));
  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const current = new Date();
      setHours(gymHoursAt(current));
      // Opening times are minute-aligned, regardless of when the page loaded.
      timer = window.setTimeout(refresh, 60_000 - current.getTime() % 60_000);
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return hours;
}

/* ─── SCHEDULE data ──────────────────────────────────────────────────────── */
// Some browsers focus a scroll region without scrolling it on arrow keys.
function scrollTable(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const region = event.currentTarget;
  if (region.scrollWidth <= region.clientWidth) return;
  event.preventDefault();
  region.scrollLeft += event.key === "ArrowRight" ? 80 : -80;
}

const schedule = [
  {
    time: "6:00 – 8:00 AM",
    mon: "Strength",
    tue: "Power Yoga",
    wed: "Kickboxing",
    thu: "Zumba",
    fri: "Circuit",
    sat: "Open Gym",
  },
  {
    time: "8:00 AM – 12:00 PM",
    mon: "Open Gym",
    tue: "Open Gym",
    wed: "Open Gym",
    thu: "Open Gym",
    fri: "Open Gym",
    sat: "Open Gym",
  },
  {
    time: "12:00 – 2:00 PM",
    mon: "Rest / Closed",
    tue: "Rest / Closed",
    wed: "Rest / Closed",
    thu: "Rest / Closed",
    fri: "Rest / Closed",
    sat: "Rest / Closed",
  },
  {
    time: "2:00 – 4:00 PM",
    mon: "Trainer Workout",
    tue: "Trainer Workout",
    wed: "Trainer Workout",
    thu: "Trainer Workout",
    fri: "Trainer Workout",
    sat: "Trainer Workout",
  },
  {
    time: "4:00 – 6:00 PM",
    mon: "Open Gym",
    tue: "Open Gym",
    wed: "Open Gym",
    thu: "Open Gym",
    fri: "Open Gym",
    sat: "Open Gym",
  },
  {
    time: "6:00 – 10:00 PM",
    mon: "Zumba / Gym",
    tue: "Kickboxing / Gym",
    wed: "Yoga / Gym",
    thu: "Bollywood / Gym",
    fri: "Strength / Gym",
    sat: "Open Gym",
  },
];

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function Home() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerLogoRef = useRef<HTMLButtonElement>(null);
  const mobileMenuFirstItemRef = useRef<HTMLButtonElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDialogElement>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [formDone, setFormDone] = useState(false);
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState("");
  const [submittedPlan, setSubmittedPlan] = useState("");
  const offerRemainingMs = useRef(20_000);
  const offerShown = useRef(false);
  const [showPopup, setShowPopup] = useState(false);
  const offerRef = useRef<HTMLDialogElement>(null);
  const { dailyLabel, gymStatus } = useGymHours();

  useEffect(() => {
    if (mobileMenuOpen || offerShown.current) return;
    try {
      if (sessionStorage.getItem("df_popup")) return;
    } catch {
      // Skip the optional offer when we cannot check whether it was shown.
      return;
    }
    const started = performance.now();
    const t = setTimeout(() => {
      offerShown.current = true;
      setShowPopup(true);
      try {
        sessionStorage.setItem("df_popup", "1");
      } catch {
        // The in-memory flag still prevents repeats when storage is full.
      }
    }, offerRemainingMs.current);
    return () => {
      clearTimeout(t);
      offerRemainingMs.current = Math.max(0, offerRemainingMs.current - (performance.now() - started));
    };
  }, [mobileMenuOpen]);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 600], [0, 160]);

  useEffect(() => {
    const fn = () => {
      setIsScrolled(window.scrollY > 60);
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docH > 0 ? (window.scrollY / docH) * 100 : 0);
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    applyPageMeta(HOME_PAGE_META);
    const id = window.location.hash.replace(/^#/, "");
    if (!id) return;
    const target = document.getElementById(id);
    if (id === "contact") {
      if (document.activeElement !== document.body) return;
      target?.querySelector("h2")?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: "instant" });
      return;
    }
    target?.scrollIntoView();
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const menu = mobileMenuRef.current;
    const trigger = menuTriggerRef.current;
    if (!trigger) return;
    const closeOnDesktop = () => {
      if (trigger.getClientRects().length || !menu?.open) return;
      menu.close();
      // The mobile trigger is hidden at this breakpoint.
      headerLogoRef.current?.focus({ preventScroll: true });
    };
    // Text resizing can switch the header layout without a viewport resize.
    const observer = new ResizeObserver(closeOnDesktop);
    observer.observe(trigger);
    closeOnDesktop();
    return () => observer.disconnect();
  }, [mobileMenuOpen]);

  type ContactFormValues = {
    name: string;
    phone: string;
    email: string;
    plan: string;
    message?: string | null;
  };

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSubmissionSchema) as Resolver<ContactFormValues>,
    defaultValues: {
      name: "", phone: "", email: "", message: "",
      plan: window.location.hash === "#contact" && new URLSearchParams(window.location.search).get("trial") === "free"
        ? "Free Trial" : "",
    },
  });

  const { isSubmitting } = form.formState;
  const planPointer = useRef<{ x: number; y: number } | null>(null);
  const selectedPlan = useWatch({ control: form.control, name: "plan" });

  const contactForm = useRef<HTMLFormElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const nextFocus = useRef<{ target: "result" | "name"; scrollY: number } | null>(null);

  function canFocusContact() {
    // The panel stays mounted during its exit animation. The toggle reflects
    // whether the visitor is still using the coach, even with focus on body.
    if (document.querySelector('[aria-controls="dotfit-coach-panel"][aria-expanded="true"]')) {
      return false;
    }
    const active = document.activeElement;
    return active === document.body || Boolean(active?.closest('[aria-labelledby="offer-title"]'));
  }

  function prepareResult() {
    const element = contactForm.current;
    if (!element || !(element.contains(document.activeElement) || canFocusContact())) return;
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      nextFocus.current = { target: "result", scrollY: window.scrollY };
    }
  }

  function returnToForm() {
    nextFocus.current = { target: "name", scrollY: window.scrollY };
    setFormDone(false);
    setHandoffUrl(null);
  }

  useEffect(() => {
    const pending = nextFocus.current;
    // Wait for the automatic offer to close. Opening navigation or moving
    // focus elsewhere is an intentional departure from the form.
    if (showPopup && !mobileMenuOpen) return;
    nextFocus.current = null;
    if (!pending || mobileMenuOpen || !canFocusContact()) return;
    const field = pending.target === "result"
      ? resultHeading.current
      : contactForm.current?.elements.namedItem("name");
    if (!(field instanceof HTMLElement)) return;
    // A shorter result can move above the viewport without the visitor
    // scrolling. Only recheck the section if the scroll position changed.
    if (window.scrollY !== pending.scrollY) {
      const section = field.closest("#contact")?.getBoundingClientRect();
      if (!section || section.bottom <= 0 || section.top >= window.innerHeight) return;
    }
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: "center", behavior: "instant" });
  }, [formDone, handoffUrl, showPopup, mobileMenuOpen]);

  async function onSubmit(values: {
    name: string;
    phone: string;
    email: string;
    plan: string;
    message?: string | null;
  }) {
    try {
      const res = await fetch(`${BASE_URL}api/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body: unknown = await res.json().catch(() => null);
      if (res.status === 201 && confirmsContact(body, values)) {
        setHandoffUrl(null);
        prepareResult();
        setSubmittedName(values.name.split(" ")[0]);
        setSubmittedPlan(values.plan);
        setFormDone(true);
        form.reset();
        return;
      }
      const message = contactApiErrorMessage(body);
      if (!message) {
        prepareResult();
        setHandoffUrl(whatsappHandoffUrl(values));
        return;
      }
      throw new Error(message);
    } catch (err) {
      if (err instanceof TypeError) {
        prepareResult();
        setHandoffUrl(whatsappHandoffUrl(values));
        return;
      }
      form.setError("root.server", {
        type: "server",
        message:
          err instanceof Error && err.message
            ? err.message
            : "Please call +91 95272 37213 directly.",
      });
    }
  }

  const scrollTo = (id: string, keyboardJump = false) => {
    mobileMenuRef.current?.close();
    if (id === "contact") setCoachOpen(false);
    const target = document.getElementById(id);
    if ((mobileMenuOpen || keyboardJump) && target) {
      target.querySelector<HTMLElement>("h1, h2, h3")?.focus({ preventScroll: true });
    }
    target?.scrollIntoView({ behavior: keyboardJump ? "instant" : "smooth" });
  };

  const sectionIds = {
    About: "about",
    Classes: "classes",
    Pricing: "pricing",
    Team: "team",
    Gallery: "gallery",
    FAQ: "faq",
    Location: "location",
    Facilities: "facilities",
    Contact: "contact",
  } as const;

  const bookPlan = (plan: string, keyboardJump = false) => {
    setFormDone(false);
    form.setValue("plan", plan, { shouldValidate: true });
    setHandoffUrl(null);
    scrollTo("contact", keyboardJump);
  };

  /* ─── RENDER ──────────────────────────────────────────────────────────── */
  return (
    <div
      className="min-h-screen bg-white text-gray-900 overflow-x-hidden selection:bg-primary selection:text-white"
    >
      {/* ── Offer popup ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showPopup && (
          <OfferPopup
            bookingDisabled={isSubmitting}
            onClose={() => setShowPopup(false)}
            onBook={() => {
              offerRef.current?.close();
              bookPlan("Free Trial");
              document.querySelector<HTMLElement>("#contact h2")?.focus({ preventScroll: true });
            }}
            dialogRef={offerRef}
          />
        )}
      </AnimatePresence>

      {/* ── Scroll progress bar ────────────────────────────────────────── */}
      <div
        className="fixed top-0 left-0 z-[70] h-[3px] bg-primary transition-all duration-75 shadow-[0_0_8px_rgba(92,126,32,0.8)]"
        style={{ width: `${scrollPct}%` }}
      />

      {/* ── Promo announcement bar ─────────────────────────────────────── */}
      <div
        className="text-white text-center py-2 px-4 text-xs font-black uppercase tracking-widest z-[60] relative transition-colors duration-700 bg-primary"
        style={{ marginTop: "3px" }}
      >
        {dailyLabel} &nbsp;|&nbsp;
        <button
          disabled={isSubmitting}
          onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
          className="underline underline-offset-2 hover:no-underline"
        >
          Book Free Trial →
        </button>
      </div>

      {/* ── Navigation ────────────────────────────────────────────────── */}
      <nav
        aria-label="Main navigation"
        className={`@container fixed left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-white/98 backdrop-blur-md border-b border-gray-100 py-3 shadow-sm top-0" : "bg-transparent py-5"}`}
        style={{ top: isScrolled ? "3px" : "35px" }}
      >
        <div className="container mx-auto px-4 md:px-6 flex items-center gap-4 md:gap-8">
          <button
            ref={headerLogoRef}
            type="button"
            className="cursor-pointer bg-transparent border-0 p-0 flex items-center shrink-0"
            onClick={(event) => scrollTo("hero", event.detail === 0)}
            aria-label="Go to top — Dotfit Fitness"
          >
            <img
              src={assetUrl("logo-icon.png")}
              alt="Dotfit Fitness"
              width={44}
              height={44}
              className="h-11 w-11 md:h-12 md:w-12 object-contain drop-shadow-md"
            />
          </button>
          <div className="hidden md:flex items-center gap-2 @min-[64rem]:gap-6 ml-auto">
            <div className="hidden @min-[48rem]:flex items-center gap-[inherit]" role="menubar">
              {[
                "About",
                "Classes",
                "Pricing",
                "Team",
                "Gallery",
                "FAQ",
                "Location",
              ].map((item) => (
                <button
                  key={item}
                  role="menuitem"
                  onClick={(event) =>
                    scrollTo(sectionIds[item as keyof typeof sectionIds], event.detail === 0)
                  }
                  aria-label={`Navigate to ${item} section`}
                  className={`text-xs font-bold transition-colors uppercase tracking-widest ${isScrolled ? "text-gray-700 hover:text-primary" : "text-white/90 hover:text-primary"}`}
                >
                  {item}
                </button>
              ))}
              <a
                href={`${BASE_URL}guide`}
                className={`text-xs font-bold transition-colors uppercase tracking-widest ${isScrolled ? "text-gray-700 hover:text-primary" : "text-white/90 hover:text-primary"}`}
              >
                Guide
              </a>
            </div>
            <Button
              disabled={isSubmitting}
              onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
              className="bg-primary hover:bg-primary/90 text-white rounded-none uppercase tracking-widest font-bold text-xs h-9 px-5 shadow-md shadow-primary/20"
            >
              Free Trial
            </Button>
          </div>
          <button
            ref={menuTriggerRef}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            className={`ml-auto md:ml-0 md:@min-[48rem]:hidden ${isScrolled ? "text-gray-900" : "text-white"}`}
            onClick={(event) => {
              // WebKit may leave a tapped button unfocused. Give the dialog a return target.
              event.currentTarget.focus({ preventScroll: true });
              mobileMenuRef.current?.showModal();
              mobileMenuFirstItemRef.current?.focus();
              setMobileMenuOpen(true);
            }}
          >
            <Menu size={26} aria-hidden="true" />
          </button>
        </div>
      </nav>

      {/* ── Mobile full-screen menu ────────────────────────────────────── */}
      <dialog
        ref={mobileMenuRef}
        id="mobile-menu"
        aria-label="Mobile navigation menu"
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-white text-gray-900"
        onClose={(event) => {
          // A queued close can arrive after a quick reopen.
          setMobileMenuOpen(event.currentTarget.open);
        }}
      >
        <div className="mt-14 h-[calc(100%-3.5rem)] overflow-y-auto overscroll-contain">
          <div className="flex min-h-full flex-col items-center justify-center gap-6 px-4 pb-6">
            <button
              type="button"
              ref={mobileMenuFirstItemRef}
              onClick={(event) => scrollTo("hero", event.detail === 0)}
              aria-label="Go to top — Dotfit Fitness"
              className="flex items-center gap-3 mb-2"
            >
              <img
                src={assetUrl("logo-icon.png")}
                alt="Dotfit Fitness"
                width={48}
                height={48}
                className="h-12 w-12 object-contain drop-shadow-md"
              />
            </button>
            {[
              "About",
              "Classes",
              "Pricing",
              "Facilities",
              "Team",
              "Gallery",
              "FAQ",
              "Location",
              "Contact",
            ].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() =>
                  scrollTo(sectionIds[item as keyof typeof sectionIds])
                }
                aria-label={`Go to ${item} section`}
                className="text-2xl font-display font-black text-gray-900 hover:text-primary transition-colors uppercase tracking-widest"
              >
                {item}
              </button>
            ))}
            <a
              href={pageUrl("/guide")}
              className="text-2xl font-display font-black text-gray-900 hover:text-primary transition-colors uppercase tracking-widest"
            >
              Guide
            </a>
            <div className="flex gap-4 mt-4">
              {[
                {
                  href: "https://www.instagram.com/dotfitfitness/",
                  label: "Instagram",
                  icon: <Instagram className="w-6 h-6" aria-hidden="true" />,
                },
                {
                  href: "https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!%20I%27d%20like%20to%20book%20a%20free%20trial%20session.",
                  label: "WhatsApp",
                  icon: (
                    <MessageCircle className="w-6 h-6" aria-hidden="true" />
                  ),
                },
                {
                  href: "https://www.facebook.com/DotfitFitness/",
                  label: "Facebook",
                  icon: <Facebook className="w-6 h-6" aria-hidden="true" />,
                },
                {
                  href: "https://www.linkedin.com/company/dotfit-fitness/",
                  label: "LinkedIn",
                  icon: <Linkedin className="w-6 h-6" aria-hidden="true" />,
                },
              ].map((s, i) => (
                <a
                  key={i}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="text-gray-600 hover:text-primary"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close menu"
          className="absolute top-0 right-0 flex h-14 w-14 items-center justify-center bg-white"
          onClick={() => mobileMenuRef.current?.close()}
        >
          <X size={26} aria-hidden="true" />
        </button>
      </dialog>

      {/* ── Desktop floating buttons ───────────────────────────────────── */}
      <div className="fixed bottom-5 left-5 z-50 hidden md:flex flex-col gap-3">
        <a
          href="tel:+919527237213"
          aria-label="Call Dotfit Fitness"
          className="w-14 h-14 bg-primary text-white rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(92,126,32,0.4)] hover:scale-110 transition-transform"
        >
          <Phone className="w-6 h-6" aria-hidden="true" />
        </a>
        <a
          href="https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!%20I%27d%20like%20to%20book%20a%20free%20trial%20session."
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Dotfit Fitness"
          className="w-14 h-14 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(37,211,102,0.5)] hover:scale-110 transition-transform"
        >
          <MessageCircle className="w-7 h-7" />
        </a>
      </div>

      {/* ── Scroll to top ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {scrollPct > 8 && (
          <motion.button
            key="scroll-top"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => {
              if (event.detail === 0) scrollTo("hero", true);
              else window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="Scroll to top"
            className="fixed bottom-5 right-5 z-50 w-11 h-11 bg-primary text-white hidden md:flex items-center justify-center shadow-xl hover:bg-primary/90 transition-colors"
          >
            <ChevronUp className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <ChatWidget open={coachOpen} onOpenChange={setCoachOpen} />

      {/* ── Desktop floating "Book Trial" left side tab ─────────────────── */}
      <button
        disabled={isSubmitting}
        onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
        className="fixed left-0 top-1/2 z-50 hidden lg:flex items-center gap-2 bg-primary text-white font-black uppercase tracking-widest text-[11px] px-3 py-4 shadow-xl shadow-primary/30 hover:bg-primary/90 transition-colors"
        style={{
          writingMode: "vertical-rl",
          transform: "translateY(-50%) rotate(180deg)",
        }}
      >
        <CalendarCheck className="w-4 h-4 shrink-0" />
        Book Free Trial
      </button>

      {/* ── Mobile sticky bottom bar ───────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex md:hidden border-t border-gray-200 shadow-2xl">
        <a
          href="tel:+919527237213"
          className="flex-1 h-14 bg-gray-900 text-white flex items-center justify-center gap-2 font-black uppercase tracking-widest text-xs"
        >
          <Phone className="w-4 h-4 text-primary" /> Call Now
        </a>
        <a
          href="https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!%20I%27d%20like%20to%20book%20a%20free%20trial%20session."
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-14 bg-[#25D366] text-white flex items-center justify-center gap-2 font-black uppercase tracking-widest text-xs"
        >
          <MessageCircle className="w-4 h-4" /> WhatsApp
        </a>
        <button
          disabled={isSubmitting}
          onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
          className="flex-1 h-14 bg-primary text-white flex items-center justify-center gap-2 font-black uppercase tracking-widest text-xs"
        >
          <CalendarCheck className="w-4 h-4" /> Book Trial
        </button>
      </div>

      {/* ════════════════════════════ HERO ══════════════════════════════ */}
      <section
        id="hero" aria-label="Training at Dotfit"
        className="relative min-h-[100dvh] flex items-center pt-20 overflow-hidden bg-gray-950"
      >
        <motion.div className="absolute inset-0 z-0" style={{ y: heroY }}>
          <img
            src={assetUrl("hero.webp")}
            alt="Dotfit Fitness Gym Floor — 5th Floor, Baner Pune"
            fetchPriority="high"
            decoding="async"
            width={1920}
            height={1080}
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-gray-950/70 to-transparent" />
        </motion.div>
        <div className="container relative z-10 mx-auto px-4 md:px-6">
          <div className="max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 border border-primary/40 bg-primary/10 backdrop-blur-sm"
            >
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-xs font-black tracking-widest uppercase text-white">
                5th floor  /  Baner  /  Since 2012
              </span>
            </motion.div>
            <motion.h1 id="main-content" tabIndex={-1}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.8,
                delay: 0.2,
                ease: [0.21, 0.47, 0.32, 0.98],
              }}
              className="scroll-mt-44 text-6xl md:text-8xl lg:text-[108px] font-display font-black leading-[0.88] tracking-tighter mb-5 uppercase text-white"
            >
              Strength.
              <br />
              <span className="text-primary">Cardio.</span>
              <br />
              Classes.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.42 }}
              className="text-xl md:text-2xl font-display font-black text-white/90 mb-3 tracking-wide uppercase"
            >
              Dotfit Fitness • Baner, Pune
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.54 }}
              className="text-base text-white/60 mb-10 max-w-xl font-medium leading-relaxed"
            >
              Train on the gym floor or join a coached session. Check the class schedule and compare memberships before you visit.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.66 }}
              className="flex flex-col sm:flex-row gap-4 pb-20 md:pb-0"
            >
              <Button
                disabled={isSubmitting}
                onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
                size="lg"
                className="h-14 px-10 bg-primary hover:bg-primary/90 text-white rounded-none text-sm uppercase tracking-widest font-black group shadow-xl shadow-primary/30"
              >
                Book Free Trial{" "}
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                onClick={(event) => scrollTo("pricing", event.detail === 0)}
                size="lg"
                variant="outline"
                className="h-14 px-10 border-white/20 bg-white/5 hover:bg-white/10 hover:border-primary/40 text-white rounded-none text-sm uppercase tracking-widest font-bold"
              >
                View Plans
              </Button>
              <a
                href="tel:+919527237213"
                className="h-14 px-8 border border-white/20 bg-transparent hover:bg-white/5 text-white rounded-none text-sm uppercase tracking-widest font-bold flex items-center gap-2 justify-center transition-colors"
              >
                <Phone className="w-4 h-4 text-primary" /> +91 95272 37213
              </a>
            </motion.div>
          </div>
        </div>
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 cursor-pointer hidden md:flex"
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          onClick={() => scrollTo("trust")}
        >
          <span className="text-white/80 text-xs uppercase tracking-widest font-bold">
            Scroll
          </span>
          <ChevronDown className="w-5 h-5 text-white/80" />
        </motion.div>
      </section>

      {/* ════════════════════════ TRUST STRIP ═══════════════════════════ */}
      <div
        id="trust"
        className="bg-white border-b border-gray-100 py-4 overflow-hidden"
      >
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
          className="flex items-center whitespace-nowrap"
        >
          {[
            {
              icon: (
                <Star className="w-4.5 h-4.5 text-amber-400 fill-amber-400" />
              ),
              label: "4.2/5 Google Rating",
              sub: "726+ Reviews",
            },
            {
              icon: <Shield className="w-4.5 h-4.5 text-primary" />,
              label: "K11 Certified Facility",
              sub: "International Standard",
            },
            {
              icon: <Users className="w-4.5 h-4.5 text-primary" />,
              label: "25,000+ Members",
              sub: "Since 2012",
            },
            {
              icon: gymStatus.open ? (
                <div className="w-4.5 h-4.5 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                </div>
              ) : (
                <div className="w-4.5 h-4.5 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                </div>
              ),
              label: gymStatus.open ? "Open Now" : "Currently Closed",
              sub: gymStatus.sub,
            },
            {
              icon: <Flame className="w-4.5 h-4.5 text-primary" />,
              label: "Open Gym",
              sub: "Annual from ₹10,000",
            },
            {
              icon: <Timer className="w-4.5 h-4.5 text-primary" />,
              label: "30-Min Response",
              sub: "Call or WhatsApp",
            },
            {
              icon: <Wind className="w-4.5 h-4.5 text-primary" />,
              label: "Fully Air-Conditioned",
              sub: "5th Floor Facility",
            },
            {
              icon: (
                <Star className="w-4.5 h-4.5 text-amber-400 fill-amber-400" />
              ),
              label: "4.2/5 Google Rating",
              sub: "726+ Reviews",
            },
            {
              icon: <Shield className="w-4.5 h-4.5 text-primary" />,
              label: "K11 Certified Facility",
              sub: "International Standard",
            },
            {
              icon: <Users className="w-4.5 h-4.5 text-primary" />,
              label: "25,000+ Members",
              sub: "Since 2012",
            },
            {
              icon: gymStatus.open ? (
                <div className="w-4.5 h-4.5 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                </div>
              ) : (
                <div className="w-4.5 h-4.5 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                </div>
              ),
              label: gymStatus.open ? "Open Now" : "Currently Closed",
              sub: gymStatus.sub,
            },
            {
              icon: <Flame className="w-4.5 h-4.5 text-primary" />,
              label: "Open Gym",
              sub: "Annual from ₹10,000",
            },
            {
              icon: <Timer className="w-4.5 h-4.5 text-primary" />,
              label: "30-Min Response",
              sub: "Call or WhatsApp",
            },
            {
              icon: <Wind className="w-4.5 h-4.5 text-primary" />,
              label: "Fully Air-Conditioned",
              sub: "5th Floor Facility",
            },
          ].map((t, i) => (
            <div
              key={i}
              className="flex items-center gap-3 shrink-0 px-8 border-r border-gray-100 last:border-r-0"
            >
              <span className="text-primary">{t.icon}</span>
              <div>
                <div className="text-sm font-black text-gray-900 leading-none">
                  {t.label}
                </div>
                <div className="text-xs text-gray-600 font-medium mt-0.5">
                  {t.sub}
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* ════════════════════ ABOUT / OUR STORY ═════════════════════════ */}
      <section id="about" className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <span className="text-primary font-black text-xs uppercase tracking-widest">
                  Est. 2012 · Baner, Pune
                </span>
                <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-6 text-gray-900">
                  Our <span className="text-primary">Story</span>
                </h2>
                <p className="text-gray-600 font-medium leading-relaxed mb-5">
                  Dotfit Fitness was founded in 2012 with a single vision: make
                  world-class fitness accessible to every person in Baner, Pune.
                  Starting from a modest setup, we invested aggressively in
                  equipment, trainer certification, and member experience.
                </p>
                <p className="text-gray-600 font-medium leading-relaxed mb-8">
                  Today, from our 5th-floor facility at Srushti Elegance, we
                  serve 25,000+ members — backed by a K11 Certified team, a
                  strict 1:4 trainer-to-member ratio, and a relentless focus on
                  delivering real, measurable results.
                </p>
              </motion.div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    icon: <Target className="w-5 h-5 text-primary" />,
                    label: "Mission",
                    text: "Results for every member, every day",
                  },
                  {
                    icon: <Sparkles className="w-5 h-5 text-primary" />,
                    label: "Vision",
                    text: "Pune's most trusted fitness brand",
                  },
                  {
                    icon: <Shield className="w-5 h-5 text-primary" />,
                    label: "Certified",
                    text: "K11 International Standard",
                  },
                  {
                    icon: <Heart className="w-5 h-5 text-primary" />,
                    label: "Community",
                    text: "25,000+ happy members",
                  },
                ].map((item, idx) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.08, duration: 0.45 }}
                    whileHover={{
                      y: -3,
                      boxShadow: "0 8px 24px rgba(92,126,32,0.10)",
                    }}
                    className="flex gap-3 p-4 bg-[#f8fbf3] border border-gray-100 hover:border-primary/30 transition-all cursor-default"
                  >
                    {item.icon}
                    <div>
                      <div className="text-xs font-black uppercase tracking-widest text-gray-500">
                        {item.label}
                      </div>
                      <div className="text-sm font-bold text-gray-800 mt-0.5">
                        {item.text}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Milestone timeline */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-8">
                Our Journey
              </h3>
              <div className="relative pl-8 border-l-2 border-gray-100 space-y-0">
                {[
                  {
                    year: "2012",
                    event: "Founded in Baner",
                    detail:
                      "Dotfit Fitness opens its doors with a vision to transform Pune's fitness culture.",
                  },
                  {
                    year: "2014",
                    event: "Full 5th Floor Expansion",
                    detail:
                      "Doubled facility size — dedicated zones for weights, cardio, and group classes.",
                  },
                  {
                    year: "2016",
                    event: "K11 Certification Achieved",
                    detail:
                      "Became one of Pune's first K11 certified gyms — international training standards.",
                  },
                  {
                    year: "2018",
                    event: "10,000 Member Milestone",
                    detail:
                      "Hit 10,000 members and launched our dedicated nutrition counseling program.",
                  },
                  {
                    year: "2020",
                    event: "Recovery Zone Launch",
                    detail:
                      "Added professional sauna, steam room, and post-workout recovery facilities.",
                  },
                  {
                    year: "2022",
                    event: "25,000 Members Strong",
                    detail:
                      "Expanded personal training programs and launched Bollywood Beats classes.",
                  },
                  {
                    year: "2026",
                    event: "25,000+ Members Today",
                    detail:
                      "Baner's #1 gym — still growing, still delivering real results every day.",
                  },
                ].map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.07 }}
                    className="relative pb-7 last:pb-0"
                  >
                    <div className="absolute -left-[37px] top-1 w-4 h-4 rounded-full border-2 border-primary bg-white" />
                    <div className="text-xs font-black text-primary uppercase tracking-widest mb-0.5">
                      {m.year}
                    </div>
                    <div className="text-base font-black text-gray-900">
                      {m.event}
                    </div>
                    <div className="text-xs text-gray-500 font-medium mt-0.5">
                      {m.detail}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════ STATS ─ animated ══════════════════════ */}
      <section className="py-20 bg-[#f8fbf3]">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatBox
              value={25000}
              suffix="+"
              label="Happy Members"
              icon={<Users className="w-7 h-7 text-primary mx-auto" />}
            />
            <StatBox
              value={13}
              suffix="+"
              label="Years Running"
              icon={<Trophy className="w-7 h-7 text-primary mx-auto" />}
            />
            <StatBox
              value={4}
              suffix=":1"
              label="Member Trainer Ratio"
              icon={<Activity className="w-7 h-7 text-primary mx-auto" />}
            />
            <StatBox
              value={726}
              suffix="+"
              label="Google Reviews"
              icon={<Star className="w-7 h-7 text-amber-400 mx-auto" />}
            />
          </div>
        </div>
      </section>

      {/* ════════════════════ WHY DOTFIT ════════════════════════════════ */}
      <section className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Why Choose Us
            </span>
            <h2 className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Not Just a Gym.
              <br />
              <span className="text-primary">A Lifestyle.</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto font-medium">
              Dotfit Fitness is Baner's most complete fitness ecosystem — built
              around your results, not just your membership fee.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Shield className="w-8 h-8 text-primary" />,
                title: "K11 Certified Facility",
                desc: "Internationally recognized certification ensuring world-class training standards, safety protocols, and equipment quality.",
              },
              {
                icon: <Timer className="w-8 h-8 text-primary" />,
                title: "Open Gym",
                desc: "Train between 12 PM and 5 PM and unlock massively discounted memberships. Annual plan starts at just ₹10,000.",
              },
              {
                icon: <Wind className="w-8 h-8 text-primary" />,
                title: "Fully Air-Conditioned",
                desc: "5th floor, 100% air-conditioned facility with premium lighting, ventilation, sauna, steam room, and spacious locker rooms.",
              },
              {
                icon: <Apple className="w-8 h-8 text-primary" />,
                title: "Nutrition Counseling",
                desc: "Certified nutritionists craft personalized meal plans for fat loss, muscle gain, or sports performance — included with membership.",
              },
              {
                icon: <CalendarCheck className="w-8 h-8 text-primary" />,
                title: "8+ Group Classes/Week",
                desc: "Zumba, Bollywood Beats, Kickboxing, Power Yoga, Pilates, Circuit Training, Dance Aerobics, and Bokwa — every week.",
              },
              {
                icon: <HeartPulse className="w-8 h-8 text-primary" />,
                title: "Fitness Assessments",
                desc: "Comprehensive body composition analysis, BMI tracking, and progress reports — so you always know where you stand.",
              },
              {
                icon: <Flame className="w-8 h-8 text-primary" />,
                title: "Sauna & Steam Room",
                desc: "Post-workout recovery zone with professional-grade sauna and steam room. Reduce soreness, improve circulation, relax.",
              },
              {
                icon: <Brain className="w-8 h-8 text-primary" />,
                title: "Personal Training",
                desc: "1-on-1 customized training programs by certified personal trainers for maximum results in minimum time.",
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="p-8 border-2 border-gray-100 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all group bg-white"
              >
                <div className="w-14 h-14 bg-[#f8fbf3] border border-primary/20 flex items-center justify-center mb-5 group-hover:bg-primary group-hover:border-primary transition-all">
                  <div className="group-hover:[&>*]:text-white transition-all">
                    {item.icon}
                  </div>
                </div>
                <h3 className="text-lg font-display font-black uppercase tracking-wider text-gray-900 mb-3 group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
                <p className="text-gray-500 font-medium text-sm leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════ FACILITIES ════════════════════════════════ */}
      <section id="facilities" className="py-32 bg-[#f8fbf3]">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              5th Floor, Baner
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              World-Class <span className="text-primary">Facilities</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative aspect-[16/9] md:aspect-auto md:row-span-2 overflow-hidden group bg-gray-900">
              <img
                src={assetUrl("facility-equipment.webp")}
                alt="Dotfit Fitness Power Station — premium gym equipment floor"
                loading="lazy"
                decoding="async"
                width={900}
                height={1200}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <div className="absolute bottom-8 left-8">
                <div className="inline-block px-3 py-1 bg-primary text-white text-xs font-black uppercase tracking-widest mb-3">
                  Premium Equipment
                </div>
                <h3 className="text-3xl font-display font-black uppercase tracking-wider text-white mb-2">
                  Power Station
                </h3>
                <p className="text-white/75 font-medium text-sm">
                  Cutting-edge weightlifting & functional training area
                </p>
              </div>
            </div>
            <div className="relative aspect-[16/9] overflow-hidden group bg-gray-900">
              <img
                src={assetUrl("facility-sauna.webp")}
                alt="Dotfit Fitness Recovery Zone — sauna and steam room"
                loading="lazy"
                decoding="async"
                width={900}
                height={506}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <div className="absolute bottom-6 left-6">
                <h3 className="text-2xl font-display font-black uppercase tracking-wider text-white mb-1">
                  Recovery Zone
                </h3>
                <p className="text-white/70 font-medium text-sm">
                  Sauna, Steam Room & Massage Therapy
                </p>
              </div>
            </div>
            <div className="bg-white border-2 border-gray-100 p-10 flex flex-col justify-center">
              <h3 className="text-xl font-display font-black uppercase tracking-wider mb-6 text-primary">
                Complete Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  "Premium Cardio Zone",
                  "Olympic Weightlifting Area",
                  "Functional Training Area",
                  "Sauna & Steam Room",
                  "Dedicated Locker Rooms",
                  "Personal Training Studio",
                  "Zumba & Dance Floor",
                  "Air-Conditioned 5th Floor",
                  "Nutrition Counseling Room",
                  "Group Class Area",
                  "Free Parking",
                  "CCTV Security",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-gray-700 font-medium text-sm"
                  >
                    <Check className="w-4 h-4 text-primary shrink-0" /> {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════ EQUIPMENT ZONES ══════════════════════════ */}
      <div className="bg-gray-950 py-10 border-y border-white/5">
        <div className="container mx-auto px-4 md:px-6">
          <p className="text-center text-white/80 text-xs uppercase tracking-widest font-black mb-8">
            Equipment & Training Zones
          </p>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {[
              {
                icon: <Dumbbell className="w-6 h-6" />,
                label: "Free Weights Zone",
              },
              { icon: <Bike className="w-6 h-6" />, label: "Premium Cardio" },
              { icon: <Zap className="w-6 h-6" />, label: "Functional Area" },
              {
                icon: <Activity className="w-6 h-6" />,
                label: "Cable & Pulley",
              },
              { icon: <Wind className="w-6 h-6" />, label: "Sauna & Steam" },
              { icon: <Brain className="w-6 h-6" />, label: "PT Studio" },
            ].map((z, i) => (
              <div
                key={i}
                className="flex flex-col items-center gap-2 p-5 border border-white/10 hover:border-primary/40 transition-colors group"
              >
                <div className="text-white/80 group-hover:text-primary transition-colors">
                  {z.icon}
                </div>
                <span className="text-white/80 group-hover:text-white/70 text-xs uppercase tracking-widest font-bold text-center transition-colors">
                  {z.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ════════════════════ CLASSES & SCHEDULE ════════════════════════ */}
      <section id="classes" className="py-32 bg-gray-950 text-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col lg:flex-row gap-16">
            <div className="lg:w-1/3">
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.65 }}
              >
                <span className="text-primary font-black text-xs uppercase tracking-widest">
                  Group Training
                </span>
                <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-6">
                  Group <span className="text-primary">Discipline</span>
                </h2>
                <p className="text-white/60 text-base mb-8 font-medium leading-relaxed">
                  8+ diverse weekly classes led by certified instructors. From
                  high-energy Zumba to calming Yoga — there's something for
                  every goal.
                </p>
              </motion.div>
              <div className="space-y-3 mb-8">
                {[
                  {
                    label: "Morning Batch",
                    time: "6:00 AM – 9:00 AM",
                    color: "border-primary",
                  },
                  {
                    label: "Open Gym",
                    time: "12:00 PM – 5:00 PM",
                    color: "border-primary/40",
                    note: "Discounted Membership",
                  },
                  {
                    label: "Evening Batch",
                    time: "4:00 PM – 10:00 PM",
                    color: "border-primary",
                  },
                ].map((b) => (
                  <div
                    key={b.label}
                    className={`bg-white/5 p-5 border-l-4 ${b.color}`}
                  >
                    <div className="text-primary font-black uppercase tracking-widest text-xs mb-1">
                      {b.label}
                    </div>
                    <div className="text-xl font-black tracking-tight">
                      {b.time}
                    </div>
                    {b.note && (
                      <div className="text-primary/70 text-xs font-bold uppercase tracking-wider mt-1">
                        {b.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  "Dance Aerobics",
                  "Bokwa",
                  "Strengthening",
                  "Pilates",
                  "Circuit Training",
                ].map((t) => (
                  <span
                    key={t}
                    className="px-3 py-1.5 border border-white/15 text-white/80 uppercase tracking-wider text-xs font-bold"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="lg:w-2/3 flex flex-col gap-8">
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    title: "Zumba & Bollywood Beats",
                    img: assetUrl("class-zumba.webp"),
                    inst: "Sikandar & Gajendra",
                  },
                  {
                    title: "Kickboxing & Boxing",
                    img: assetUrl("class-kickboxing.webp"),
                    inst: "Certified Trainers",
                  },
                  {
                    title: "Power Yoga & Pilates",
                    img: assetUrl("class-yoga.webp"),
                    inst: "Poonam & Kale",
                  },
                  {
                    title: "Circuit & Body Building",
                    img: assetUrl("facility-equipment.webp"),
                    inst: "Floor Managers",
                  },
                ].map((cls, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="group relative aspect-video overflow-hidden bg-gray-900 border border-white/10"
                  >
                    <img
                      src={cls.img}
                      alt={cls.title}
                      loading="lazy"
                      decoding="async"
                      width={480}
                      height={270}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-60 group-hover:opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                      <h3 className="text-sm font-display font-black uppercase tracking-widest mb-1">
                        {cls.title}
                      </h3>
                      <p className="text-white/80 text-xs font-medium">
                        {cls.inst}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
              <div
                role="region"
                aria-labelledby="weekly-schedule"
                onKeyDown={scrollTable}
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 id="weekly-schedule" className="text-sm font-display font-black uppercase tracking-widest text-primary">
                    Weekly Schedule
                  </h3>
                  <span className="text-white/80 text-xs font-medium">
                    Sunday: 6 AM – 12 PM · Closed rest of day
                  </span>
                </div>
                <table aria-labelledby="weekly-schedule" className="w-full text-xs border-collapse min-w-[500px]">
                  <thead>
                    <tr>
                      <th scope="col" className="bg-primary text-white px-3 py-2.5 text-left font-black uppercase tracking-wider text-xs whitespace-nowrap">
                        Time Slot
                      </th>
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                        <th
                          scope="col"
                          key={d}
                          className="bg-white/10 text-white px-3 py-2.5 font-black uppercase tracking-wider text-center"
                        >
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((row, i) => (
                      <tr
                        key={i}
                        className={i % 2 === 0 ? "bg-white/[0.03]" : ""}
                      >
                        <th scope="row" className="text-left px-3 py-2.5 text-white/80 font-bold whitespace-nowrap border-b border-white/5">
                          {row.time}
                        </th>
                        {[
                          row.mon,
                          row.tue,
                          row.wed,
                          row.thu,
                          row.fri,
                          row.sat,
                        ].map((cell, j) => (
                          <td
                            key={j}
                            className={`px-3 py-2.5 text-center font-medium border-b border-white/5 ${cell.includes("Happy") ? "text-primary font-black bg-primary/10" : "text-white/60"}`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-white/75 text-xs mt-2">
                  * Schedule may vary. Confirm on WhatsApp +91 95272 37213
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════ PRICING ═══════════════════════════════════ */}
      <section id="pricing" className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              No Hidden Fees
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Transparent <span className="text-primary">Pricing</span>
            </h2>
            <p className="text-gray-500 text-lg font-medium">
              Train during the day for premium access and steady progress.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 mb-16">
            {[
              { duration: "1 Month", regular: 3500, happy: 3000 },
              { duration: "3 Months", regular: 5500, happy: 5000 },
              { duration: "6 Months", regular: 7500, happy: 7000 },
              {
                duration: "1 Year",
                regular: 12000,
                happy: 10000,
                popular: true,
              },
            ].map((plan, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.55 }}
                whileHover={
                  plan.popular
                    ? { y: -8, boxShadow: "0 24px 48px rgba(92,126,32,0.25)" }
                    : { y: -6, boxShadow: "0 16px 40px rgba(0,0,0,0.10)" }
                }
                className={`relative p-8 bg-white flex flex-col cursor-default ${plan.popular ? "border-2 border-primary shadow-xl shadow-primary/10 scale-[1.02] z-10" : "border-2 border-gray-100"}`}
              >
                {plan.popular && (
                  <motion.div
                    animate={{ opacity: [1, 0.7, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-primary text-white text-xs font-black uppercase tracking-widest shadow-lg"
                  >
                    Best Value
                  </motion.div>
                )}
                <h3 className="text-2xl font-display font-black uppercase tracking-wider mb-6 text-center text-gray-900">
                  {plan.duration}
                </h3>
                <div className="space-y-4 mb-8 flex-grow">
                  <div className="text-center pb-4 border-b border-gray-100">
                    <div className="text-xs text-gray-600 uppercase tracking-widest font-bold mb-1">
                      Regular Hours
                    </div>
                    <div className="text-4xl font-display font-black text-gray-900">
                      ₹{plan.regular.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 border-2 border-primary/25 bg-[#f8fbf3] text-center">
                    <div className="text-xs text-primary uppercase font-black tracking-widest mb-1 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3" /> Daily Access
                    </div>
                    <div className="text-3xl font-display font-black text-gray-900">
                      ₹{plan.happy.toLocaleString()}
                    </div>
                    <div className="text-xs text-primary font-bold mt-1">
                      Save ₹{(plan.regular - plan.happy).toLocaleString()}
                    </div>
                  </div>
                </div>
                <Button
                  disabled={isSubmitting}
                  onClick={(event) => bookPlan(plan.duration, event.detail === 0)}
                  className={`w-full rounded-none uppercase tracking-widest font-black h-12 transition-all ${plan.popular ? "bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20" : "bg-gray-900 hover:bg-gray-800 text-white"}`}
                >
                  Select Plan
                </Button>
              </motion.div>
            ))}
          </div>

          {/* Membership comparison table */}
          <div
            role="region"
            aria-labelledby="plan-comparison"
            onKeyDown={scrollTable}
            tabIndex={0}
            className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <h3 id="plan-comparison" className="text-center text-lg font-display font-black uppercase tracking-widest text-gray-900 mb-6">
              What's Included — Plan Comparison
            </h3>
            <table aria-labelledby="plan-comparison" className="w-full border-collapse min-w-[640px] text-sm">
              <thead>
                <tr className="border-b-2 border-gray-100">
                  <th scope="col" className="text-left px-4 py-3 font-black text-xs uppercase tracking-widest text-gray-500 w-48">
                    Feature
                  </th>
                  {["1 Month", "3 Months", "6 Months", "1 Year"].map((p) => (
                    <th
                      scope="col"
                      key={p}
                      className="text-center px-4 py-3 font-black text-xs uppercase tracking-widest text-gray-900 w-1/5"
                    >
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    feature: "Full Gym Access",
                    vals: [true, true, true, true],
                  },
                  {
                    feature: "All Group Classes",
                    vals: [true, true, true, true],
                  },
                  {
                    feature: "Locker Room Access",
                    vals: [true, true, true, true],
                  },
                  {
                    feature: "Fitness Assessment",
                    vals: [true, true, true, true],
                  },
                  {
                    feature: "Nutrition Consultation",
                    vals: [false, true, true, true],
                  },
                  {
                    feature: "Sauna & Steam Room",
                    vals: [false, false, true, true],
                  },
                  {
                    feature: "Priority Batch Booking",
                    vals: [false, false, true, true],
                  },
                  {
                    feature: "Free Personal Training Sessions",
                    vals: [false, false, false, "2 Free"],
                  },
                  { feature: "Guest Pass", vals: [false, false, false, true] },
                  {
                    feature: "Progress Report (Monthly)",
                    vals: [false, true, true, true],
                  },
                ].map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-50 ${i % 2 === 0 ? "bg-[#f8fbf3]/40" : ""}`}
                  >
                    <th scope="row" className="text-left px-4 py-3 font-bold text-gray-700 text-xs">
                      {row.feature}
                    </th>
                    {row.vals.map((v, j) => (
                      <td key={j} className="text-center px-4 py-3">
                        {v === true ? (
                          <>
                            <Check aria-hidden="true" className="w-4 h-4 text-primary mx-auto" />
                            <span className="sr-only">Included</span>
                          </>
                        ) : v === false ? (
                          <>
                            <X aria-hidden="true" className="w-4 h-4 text-gray-600 mx-auto" />
                            <span className="sr-only">Not included</span>
                          </>
                        ) : (
                          <span className="text-xs font-black text-primary uppercase tracking-widest">
                            {v}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-6 text-gray-600 font-black uppercase tracking-widest text-xs">
            <span>Single Session: ₹500</span>
            <span className="text-gray-200">|</span>
            <span>7-Day Trial Pass: ₹1,500</span>
            <span className="text-gray-200">|</span>
            <span>Personal Training: On Request</span>
          </div>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!%20I%27m%20ready%20to%20buy%20a%20membership%20and%20need%20payment%20details."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-12 px-7 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-xs transition-colors"
            >
              Buy Membership
            </a>
            <button
              disabled={isSubmitting}
              onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
              className="inline-flex items-center justify-center gap-2 h-12 px-7 border-2 border-gray-200 hover:border-primary text-gray-700 hover:text-primary font-black uppercase tracking-widest text-xs transition-colors"
            >
              Book Free Trial
            </button>
          </div>
        </div>
      </section>

      {/* ════════════════════ URGENCY STRIP ═════════════════════════════ */}
      <div className="bg-gray-950 border-y border-white/5 py-6">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <p className="text-white/80 font-black uppercase tracking-widest text-sm">
                Daily slots fill fast —{" "}
                <span className="text-primary">Annual plan at ₹10,000</span>{" "}
                valid while slots last
              </p>
            </div>
            <button
              disabled={isSubmitting}
              onClick={(event) => bookPlan("1 Year", event.detail === 0)}
              className="shrink-0 h-10 px-7 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-xs transition-colors"
            >
              Claim Your Spot →
            </button>
          </div>
        </div>
      </div>

      {/* ════════════════════ TRANSFORMATIONS ═══════════════════════════ */}
      <section className="py-32 bg-[#f8fbf3] border-y border-gray-100">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65 }}
            >
              <span className="text-primary font-black text-xs uppercase tracking-widest">
                Member Stories
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
                Real <span className="text-primary">Results</span>
              </h2>
              <p className="text-gray-500 max-w-lg text-lg font-medium">
                Our members don't just work out — they transform.
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="flex gap-4"
            >
              <div className="text-center p-4 bg-white border-2 border-gray-100">
                <div className="text-3xl font-display font-black text-primary">
                  15kg
                </div>
                <div className="text-xs text-gray-600 font-bold uppercase tracking-widest">
                  Lost in 6 Months
                </div>
              </div>
              <div className="text-center p-4 bg-white border-2 border-gray-100">
                <div className="text-3xl font-display font-black text-primary">
                  8kg
                </div>
                <div className="text-xs text-gray-600 font-bold uppercase tracking-widest">
                  Muscle in 90 Days
                </div>
              </div>
            </motion.div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="relative aspect-square md:aspect-[4/3] bg-gray-100 group overflow-hidden border-2 border-gray-200">
              <img
                src={assetUrl("transformation-1.webp")}
                alt="Dotfit Fitness member transformation — real results"
                loading="lazy"
                decoding="async"
                width={800}
                height={800}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="absolute bottom-6 left-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-primary font-black uppercase tracking-widest text-sm">
                  15kg Lost · 6 Months
                </p>
              </div>
            </div>
            <div className="flex flex-col justify-center gap-6 bg-white p-8 md:p-12 border-2 border-gray-100">
              <Trophy className="w-10 h-10 text-primary" />
              <h3 className="text-3xl font-display font-black uppercase tracking-tight text-gray-900">
                Your Transformation Starts Here
              </h3>
              <p className="text-gray-500 font-medium leading-relaxed">
                With a 1:4 trainer-to-member ratio and personalized nutrition
                plans, every member gets a customized path — from Day 1.
              </p>
              <ul className="space-y-3">
                {[
                  "Personalized workout plan from Day 1",
                  "Weekly body composition tracking",
                  "Nutrition guidance included in all plans",
                  "Dedicated trainer accountability sessions",
                  "Monthly progress reports",
                ].map((pt) => (
                  <li
                    key={pt}
                    className="flex items-center gap-3 text-gray-600 font-medium text-sm"
                  >
                    <div className="w-5 h-5 bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 text-primary" />
                    </div>
                    {pt}
                  </li>
                ))}
              </ul>
              <Button
                onClick={(event) => scrollTo("contact", event.detail === 0)}
                className="w-fit bg-primary hover:bg-primary/90 text-white rounded-none uppercase tracking-widest font-black"
              >
                Start My Journey <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════ TEAM ══════════════════════════════════════ */}
      <section id="team" className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Certified Professionals
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              The <span className="text-primary">Experts</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-lg font-medium">
              Certified professionals who demand your best — every single
              session.
            </p>
          </motion.div>

          {/* Floor Managers */}
          <div className="mb-14">
            <div className="flex items-center gap-4 mb-8">
              <div className="h-px flex-1 bg-gray-100" />
              <h3 className="text-xs font-black text-primary uppercase tracking-widest whitespace-nowrap">
                Floor Managers
              </h3>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <StaffCard
                name="Ganesh"
                role="Floor Manager"
                img={assetUrl("trainer-ganesh.webp")}
                cert="K11 Certified"
              />
              <StaffCard
                name="Yogesh"
                role="Floor Manager"
                img={assetUrl("trainer-sikandar.webp")}
                cert="K11 Certified"
              />
            </div>
          </div>

          {/* Specialized Instructors */}
          <div className="mb-14">
            <div className="flex items-center gap-4 mb-8">
              <div className="h-px flex-1 bg-gray-100" />
              <h3 className="text-xs font-black text-primary uppercase tracking-widest whitespace-nowrap">
                Specialized Instructors
              </h3>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <StaffCard
                name="Poonam"
                role="Yoga Expert"
                img={assetUrl("trainer-poonam.webp")}
                cert="Yoga Alliance"
              />
              <StaffCard
                name="Kale"
                role="Yoga Instructor"
                img={assetUrl("trainer-ganesh.webp")}
                cert="Certified Yoga"
              />
              <StaffCard
                name="Sikandar"
                role="Zumba & Bollywood Beats"
                img={assetUrl("trainer-sikandar.webp")}
                cert="Zumba Licensed"
              />
              <StaffCard
                name="Gajendra"
                role="Bollywood Beats"
                img={assetUrl("trainer-sikandar.webp")}
                cert="Dance Certified"
              />
              <StaffCard
                name="Rupali"
                role="Ladies' Trainer"
                img={assetUrl("trainer-rupali.webp")}
                cert="K11 Certified"
              />
            </div>
          </div>

          {/* Personal Trainers */}
          <div className="mb-14">
            <div className="flex items-center gap-4 mb-8">
              <div className="h-px flex-1 bg-gray-100" />
              <h3 className="text-xs font-black text-primary uppercase tracking-widest whitespace-nowrap">
                Personal Trainers
              </h3>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <StaffCard
                name="Dinesh"
                role="Personal Trainer"
                img={assetUrl("trainer-ganesh.webp")}
                cert="CPT Certified"
              />
              <StaffCard
                name="Rajesh"
                role="Personal Trainer"
                img={assetUrl("trainer-sikandar.webp")}
                cert="K11 Certified"
              />
              <StaffCard
                name="Mayur"
                role="Personal Trainer"
                img={assetUrl("trainer-ganesh.webp")}
                cert="Strength Coach"
              />
              <StaffCard
                name="Tukaram"
                role="Personal Trainer"
                img={assetUrl("trainer-sikandar.webp")}
                cert="K11 Certified"
              />
            </div>
          </div>

          {/* Full roster */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#f8fbf3] p-8 border-2 border-gray-100">
            {[
              {
                title: "Trainers",
                names: [
                  "Dnyaneshwar",
                  "Aryan",
                  "Sunil",
                  "Mayur",
                  "Pravin",
                  "Rupali",
                ],
              },
              {
                title: "Personal Trainers",
                names: ["Dinesh", "Rajesh", "Mayur", "Tukaram"],
              },
              { title: "Front Desk", names: ["Prateek"] },
            ].map((group) => (
              <div key={group.title}>
                <h4 className="font-black uppercase tracking-widest text-gray-900 mb-4 text-xs border-b border-gray-200 pb-2">
                  {group.title}
                </h4>
                <div className="space-y-2">
                  {group.names.map((n) => (
                    <div
                      key={n}
                      className="flex items-center gap-2 text-gray-600 font-medium text-sm"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      {n}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════ PHOTO GALLERY ═════════════════════════════ */}
      <section id="gallery" className="py-32 bg-[#f8fbf3]">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Inside Dotfit
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              The <span className="text-primary">Experience</span>
            </h2>
          </motion.div>
          {/* Row 1: featured large + 2 stacked */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              whileHover={{ scale: 1.01 }}
              className="group relative overflow-hidden md:row-span-2 bg-gray-900 col-span-1 md:col-span-1 cursor-default"
              style={{ gridRow: "span 2" }}
            >
              <div className="relative h-64 md:h-full min-h-[320px] overflow-hidden">
                <img
                  src={assetUrl("hero.webp")}
                  alt="Main Gym Floor — Dotfit Fitness Baner"
                  loading="lazy"
                  decoding="async"
                  width={800}
                  height={1100}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-0 border-2 border-white/0 group-hover:border-primary/40 transition-all duration-500" />
                <div className="absolute bottom-0 left-0 p-5">
                  <span className="text-primary font-black uppercase tracking-widest text-[10px]">
                    Main Training Floor
                  </span>
                  <p className="text-white font-black uppercase tracking-tight text-xl leading-tight group-hover:text-primary transition-colors duration-300">
                    5th Floor
                    <br />
                    Baner, Pune
                  </p>
                </div>
              </div>
            </motion.div>
            {[
              {
                src: assetUrl("facility-equipment.webp"),
                label: "Power Station",
                sub: "Premium Equipment",
              },
              {
                src: assetUrl("facility-sauna.webp"),
                label: "Recovery & Sauna",
                sub: "Relax & Recover",
              },
            ].map((photo, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.97 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.6 }}
                whileHover={{ scale: 1.02 }}
                className="group relative overflow-hidden aspect-square bg-gray-900 cursor-default"
              >
                <img
                  src={photo.src}
                  alt={photo.label}
                  loading="lazy"
                  decoding="async"
                  width={600}
                  height={600}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute inset-0 border-2 border-white/0 group-hover:border-primary/40 transition-all duration-500" />
                <div className="absolute bottom-0 left-0 p-4 translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
                  <span className="text-primary/70 font-black uppercase tracking-widest text-[9px] block mb-0.5">
                    {photo.sub}
                  </span>
                  <span className="text-white font-black uppercase tracking-widest text-xs">
                    {photo.label}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
          {/* Row 2: 5-col strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              {
                src: assetUrl("class-zumba.webp"),
                label: "Zumba & Dance",
                sub: "Group Class",
              },
              {
                src: assetUrl("class-yoga.webp"),
                label: "Yoga & Pilates",
                sub: "Mind & Body",
              },
              {
                src: assetUrl("class-kickboxing.webp"),
                label: "Kickboxing",
                sub: "Combat Fitness",
              },
              {
                src: assetUrl("transformation-1.webp"),
                label: "Male Transformation",
                sub: "Real Results",
              },
              {
                src: assetUrl("transformation-female.webp.png"),
                label: "Female Transformation",
                sub: "Real Results",
              },
            ].map((photo, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.09, duration: 0.5 }}
                whileHover={{ scale: 1.03, y: -3 }}
                className="group relative overflow-hidden aspect-square bg-gray-900 cursor-default"
              >
                <img
                  src={photo.src}
                  alt={photo.label}
                  loading="lazy"
                  decoding="async"
                  width={400}
                  height={400}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute inset-0 border-2 border-white/0 group-hover:border-primary/40 transition-all duration-500" />
                <div className="absolute bottom-0 left-0 p-3 translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
                  <span className="text-primary/70 font-black uppercase tracking-widest text-[9px] block">
                    {photo.sub}
                  </span>
                  <span className="text-white font-black uppercase tracking-widest text-[10px]">
                    {photo.label}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-10">
            <a
              href="https://www.instagram.com/dotfitfitness/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 border-2 border-primary text-primary font-black uppercase tracking-widest text-sm hover:bg-primary hover:text-white transition-all"
            >
              <Instagram className="w-4 h-4" /> See More on Instagram
              @dotfitfitness
            </a>
          </div>
        </div>
      </section>

      {/* ════════════════════ TESTIMONIALS ══════════════════════════════ */}
      <section className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Verified Reviews
            </span>
            <h2 className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Member <span className="text-primary">Verdicts</span>
            </h2>
            <div className="flex justify-center items-center gap-2 mt-4">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 text-amber-400 ${i < 4 ? "fill-amber-400" : "fill-amber-200"}`}
                  />
                ))}
              </div>
              <span className="font-black text-xl text-gray-900">4.2 / 5</span>
              <span className="text-gray-600 text-sm font-medium">
                · 726+ Reviews on Google & JustDial
              </span>
            </div>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                text: "Trainers are very friendly and professional. They give personal attention to each member. The equipment is well-maintained and the facility is top-notch.",
                author: "Rahul S.",
                source: "Google Review",
                goal: "Fat Loss",
              },
              {
                text: "Great gym with well-maintained equipment. The Zumba classes with Sikandar sir are amazing — full energy! Highly recommend for anyone in Baner.",
                author: "Priya M.",
                source: "JustDial Review",
                goal: "Fitness",
              },
              {
                text: "Affordable pricing and excellent facilities. The sauna and steam room are a great add-on. Happy hours deal is absolutely unbeatable in Pune.",
                author: "Aakash P.",
                source: "Google Review",
                goal: "Overall Fitness",
              },
              {
                text: "Best gym in Baner. Ganesh sir and the entire team are very motivating. Lost 15kg in 6 months! The nutrition guidance made all the difference.",
                author: "Sneha R.",
                source: "Google Review",
                goal: "Fat Loss — 15kg",
              },
              {
                text: "The personal training by Dinesh sir transformed my body completely. The 1:4 trainer ratio is real — I always get personal attention. Worth every rupee.",
                author: "Vikram D.",
                source: "JustDial Review",
                goal: "Muscle Gain",
              },
              {
                text: "Yoga classes by Poonam ma'am are excellent. Perfect for stress relief after long office hours. The facility is extremely clean and well-managed.",
                author: "Anita K.",
                source: "Google Review",
                goal: "Yoga & Flexibility",
              },
            ].map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.09, duration: 0.5 }}
                whileHover={{
                  y: -5,
                  boxShadow: "0 16px 36px rgba(92,126,32,0.10)",
                }}
                className="p-7 bg-[#f8fbf3] border-2 border-gray-100 hover:border-primary/30 transition-all flex flex-col cursor-default relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-primary/0 via-primary to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, j) => (
                    <Star
                      key={j}
                      className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                    />
                  ))}
                </div>
                <span className="self-start px-2 py-1 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  {r.goal}
                </span>
                <p className="text-gray-700 font-medium text-sm leading-relaxed flex-grow italic mb-5">
                  "{r.text}"
                </p>
                <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black text-gray-900">
                      {r.author}
                    </div>
                    <div className="text-xs text-primary font-bold uppercase tracking-widest mt-0.5">
                      {r.source}
                    </div>
                  </div>
                  <Star className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
                </div>
              </motion.div>
            ))}
          </div>
          <div className="flex justify-center gap-4 mt-10 flex-wrap">
            <a
              href="https://g.page/r/CXQjnMYrSoMTEBM/review"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 border-2 border-gray-200 text-gray-600 font-black uppercase tracking-widest text-xs hover:border-primary hover:text-primary transition-all"
            >
              <Star className="w-3 h-3" /> Rate on Google
            </a>
            <a
              href="https://www.justdial.com/Pune/Dot-Fit-Fitness-Baner/020PXX20-XX20-200618142717-H5T6_BZDET"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 border-2 border-gray-200 text-gray-600 font-black uppercase tracking-widest text-xs hover:border-primary hover:text-primary transition-all"
            >
              <ExternalLink className="w-3 h-3" /> View on JustDial
            </a>
          </div>
        </div>
      </section>

      {/* ════════════════════ BMI CALCULATOR ════════════════════════════ */}
      <section className="py-24 bg-[#f8fbf3]">
        <div className="container mx-auto px-4 md:px-6 max-w-5xl">
          <div className="text-center mb-10">
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Free Tool
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tighter mt-2 text-gray-900">
              Know Your <span className="text-primary">BMI</span>
            </h2>
          </div>
          <BmiCalculator onBook={bookPlan} bookingDisabled={isSubmitting} />
        </div>
      </section>

      {/* ════════════════════ GOALS + TIPS (MERGED) ═════════════════════ */}
      <section className="bg-gray-950 text-white">
        {/* Top: Goal Cards */}
        <div className="container mx-auto px-4 md:px-6 pt-24 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-14"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Choose Your Path
            </span>
            <h2 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tighter mt-2 text-white">
              What's Your <span className="text-primary">Goal?</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: <Flame className="w-8 h-8" />,
                title: "Fat Loss",
                desc: "Cardio-focused programs, HIIT circuits, and calorie-deficit nutrition plans. Visible results in 8–12 weeks.",
                tips: [
                  "Fasted morning cardio boosts fat burn by up to 20%",
                  "HIIT 3× / week + calorie-managed meal plan",
                  "Target 500 kcal daily deficit for steady loss",
                ],
                plan: "1 Month",
                cta: "Start Burning",
              },
              {
                icon: <Dumbbell className="w-8 h-8" />,
                title: "Muscle Gain",
                desc: "Progressive overload strength training, protein-rich meal plans, and dedicated personal trainer sessions.",
                tips: [
                  "Aim for 1.6–2.2 g protein per kg bodyweight",
                  "Compound lifts 4–5× / week with progressive load",
                  "Sleep 7–9 hrs — muscles rebuild during rest",
                ],
                plan: "3 Months",
                cta: "Start Building",
              },
              {
                icon: <HeartPulse className="w-8 h-8" />,
                title: "Overall Fitness",
                desc: "Balanced mix of cardio, strength, yoga, and group classes. Improve stamina, flexibility, and energy levels.",
                tips: [
                  "Mix cardio + strength + flexibility each week",
                  "Group classes keep motivation and consistency high",
                  "1–2 rest days per week accelerate recovery",
                ],
                plan: "6 Months",
                cta: "Start Today",
              },
            ].map((g, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col p-8 bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all group"
              >
                <div className="w-14 h-14 bg-primary/10 border border-primary/30 flex items-center justify-center mb-5 text-primary group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                  {g.icon}
                </div>
                <h3 className="text-xl font-display font-black uppercase tracking-wider text-white mb-3">
                  {g.title}
                </h3>
                <p className="text-white/80 font-medium text-sm leading-relaxed mb-5">
                  {g.desc}
                </p>
                <div className="space-y-2 mb-6 flex-grow">
                  {g.tips.map((tip, j) => (
                    <div key={j} className="flex items-start gap-2">
                      <div className="w-1 h-1 rounded-full bg-primary mt-2 shrink-0" />
                      <p className="text-white/80 text-xs font-medium leading-relaxed">
                        {tip}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  disabled={isSubmitting}
                  onClick={(event) => bookPlan(g.plan, event.detail === 0)}
                  className="inline-flex items-center gap-2 text-primary font-black uppercase tracking-widest text-xs hover:gap-3 transition-all mt-auto"
                >
                  {g.cta} <ChevronRight className="w-3 h-3" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-white/5" />

        {/* Bottom: Expert Tips */}
        <div className="container mx-auto px-4 md:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <span className="text-primary font-black text-xs uppercase tracking-widest">
                Expert Advice
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tighter mt-1 text-white">
                Trainer <span className="text-primary">Tips</span>
              </h2>
            </div>
            <p className="text-white/80 font-medium text-sm max-w-xs">
              Curated insights from Dotfit's K11-certified trainers and
              nutritionists.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: <Flame className="w-5 h-5" />,
                tag: "Fat Loss",
                title: "5 Ways to Maximise Your Morning Workout",
                excerpt:
                  "Early morning workouts on an empty stomach (fasted cardio) can boost fat oxidation by up to 20%. Combine it with HIIT and a protein-rich breakfast for maximum results.",
                read: "3 min",
              },
              {
                icon: <Dumbbell className="w-5 h-5" />,
                tag: "Muscle Gain",
                title: "The Right Protein Intake for Your Goal",
                excerpt:
                  "Aim for 1.6–2.2 g of protein per kg of body weight daily. Spread intake across 4–5 meals for optimal muscle protein synthesis. Our nutritionists can personalise this for you.",
                read: "4 min",
              },
              {
                icon: <HeartPulse className="w-5 h-5" />,
                tag: "Recovery",
                title: "Why Rest Days are the Secret to Faster Progress",
                excerpt:
                  "Muscles grow during rest, not during training. Our sauna and steam room accelerate recovery by improving circulation and reducing DOMS. 1–2 rest days per week is optimal.",
                read: "3 min",
              },
            ].map((tip, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="border border-white/10 hover:border-primary/40 transition-all group bg-white/5 hover:bg-primary/5 flex flex-col p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 bg-primary/10 border border-primary/30 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                    {tip.icon}
                  </div>
                  <span className="text-primary font-black text-[10px] uppercase tracking-widest">
                    {tip.tag}
                  </span>
                </div>
                <h3 className="font-display font-black uppercase tracking-wider text-white mb-3 text-sm leading-tight group-hover:text-primary transition-colors flex-grow">
                  {tip.title}
                </h3>
                <p className="text-white/80 font-medium text-xs leading-relaxed mb-5">
                  {tip.excerpt}
                </p>
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-[10px] text-white/80 font-bold uppercase tracking-widest flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    {tip.read}
                  </span>
                  <button
                    onClick={(event) => scrollTo("contact", event.detail === 0)}
                    className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1 hover:gap-2 transition-all"
                  >
                    Ask Our Trainers <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════ FITNESS PROGRESSION GUIDE TEASER ══════════ */}
      <section className="py-24 bg-white border-y border-gray-100">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center mb-12">
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              New Member Roadmap
            </span>
            <h2 className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Fitness <span className="text-primary">Progression</span> Guide
            </h2>
            <p className="text-gray-500 font-medium text-lg leading-relaxed">
              A structured five-level path from foundational movement to
              advanced split training — designed by our K11-certified coaches.
            </p>
          </div>
          <div className="max-w-2xl mx-auto bg-[#f8fbf3] border border-gray-200 p-6 md:p-8 text-center">
            <div className="w-10 h-10 bg-primary mx-auto mb-4 flex items-center justify-center text-white font-black text-lg">
              1
            </div>
            <div className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
              Beginner · 2× / week
            </div>
            <h3 className="text-2xl font-display font-black uppercase tracking-tight mb-3 text-gray-900">
              Level 1 — Start Here
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-6">
              Begin with the foundational full-body path. Master movement
              patterns before adding load — five levels await when you're ready.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <a
                href={`${BASE_URL}guide`}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-gray-950 hover:bg-gray-900 text-white font-black uppercase tracking-widest text-sm transition-colors"
              >
                Open Full Guide <ArrowRight className="w-4 h-4" />
              </a>
              <Button
                disabled={isSubmitting}
                onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
                className="bg-primary hover:bg-primary/90 text-white rounded-none uppercase tracking-widest font-bold text-xs h-12 px-6 shadow-md shadow-primary/20"
              >
                Book Free Trial
              </Button>
            </div>
            <p className="text-xs text-gray-600 font-medium mt-4 uppercase tracking-widest">
              5 levels · 40+ exercises · Form cues · Visual references
            </p>
          </div>
        </div>
      </section>

      {/* ════════════════════ FAQ ════════════════════════════════════════ */}
      <section id="faq" className="py-32 bg-[#f8fbf3]">
        <div className="container mx-auto px-4 md:px-6 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Got Questions?
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              We Have <span className="text-primary">Answers.</span>
            </h2>
          </motion.div>
          <div className="space-y-3">
            {[
              {
                q: "Where is Dotfit Fitness located?",
                a: "We're at 136/1, 5th Floor, Srushti Elegance, Old Baner-Balewadi Road, near Salt Hotel, Balewadi Phata, Baner, Pune 411045. Just 2 minutes from Balewadi High Street.",
              },
              {
                q: "What are your operating hours?",
                a: "Mon–Sat: 6:00 AM – 12:00 PM (regular), 12:00–2:00 PM rest/closed, 2:00–4:00 PM trainer workout, 4:00–10:00 PM regular. Sunday: 6:00 AM – 12:00 PM only.",
              },
              {
                q: "Do you offer a free trial?",
                a: "Yes! Book a free trial session via the form below, WhatsApp, or call +91 95272 37213. No commitment or payment required for the trial.",
              },
              {
                q: "What are the membership options?",
                a: "We offer multiple membership durations and a free trial. Please contact the front desk for the latest plans and pricing.",
              },
              {
                q: "Can I join for a single day or short trial?",
                a: "Yes. Single session walk-in costs ₹500. A 7-day trial pass is ₹1,500.",
              },
              {
                q: "Are there ladies-only batches?",
                a: "Yes, we have specific batches and dedicated female trainers (Poonam, Rupali) for ladies. Please contact us for the current schedule.",
              },
              {
                q: "Do you provide nutrition/diet guidance?",
                a: "Yes, certified nutritionists provide personalized meal plans based on your goals — included from the 3-month plan onwards.",
              },
              {
                q: "Is the gym air-conditioned?",
                a: "Yes, the entire 5th-floor facility is fully air-conditioned including the gym floor, group class studio, and locker rooms.",
              },
              {
                q: "Do you have a sauna and steam room?",
                a: "Yes, our recovery zone includes a professional-grade sauna and steam room — available to 6-month and 1-year members.",
              },
              {
                q: "Is parking available?",
                a: "Yes, parking is available in the Srushti Elegance building complex at no extra charge.",
              },
              {
                q: "What certifications does Dotfit Fitness have?",
                a: "Dotfit Fitness is K11 Certified — an internationally recognized fitness certification ensuring world-class training standards, equipment safety, and trainer qualifications.",
              },
              {
                q: "How is the 1:4 trainer ratio maintained?",
                a: "Unlike most gyms (1:30 ratio), Dotfit maintains a strict 1 trainer per 4 members policy. This ensures your form, progress, and safety are always monitored during training.",
              },
            ].map((faq, i) => (
              <FaqItem key={i} question={faq.q} answer={faq.a} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════ AMENITIES & POLICIES ══════════════════════ */}
      <section className="py-32 bg-white border-y border-gray-100">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Gym Essentials
            </span>
            <h2 className="text-4xl md:text-6xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Amenities <span className="text-primary">&amp; Policies</span>
            </h2>
            <p className="text-gray-500 font-medium text-lg max-w-2xl mx-auto leading-relaxed">
              Everything members should know at a glance — comfort, water,
              classes, transfers, and support.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                title: "Locker Room Care",
                text: "2 dedicated cleaners maintain the male and female locker rooms throughout the day.",
              },
              {
                title: "Water Station",
                text: "Cold, normal, and hot drinking water is available from the water machine for members.",
              },
              {
                title: "Transfer Fee",
                text: "Membership transfer fee is ₹1,500–₹2,000 when a customer wants to transfer an existing membership.",
              },
              {
                title: "Referral Reward",
                text: "If an existing member brings a new client on a 6–12 month membership, the existing member gets a 1 month extension.",
              },
              {
                title: "Group Classes",
                text: "All classes are free to join and follow a first-come, first-served space policy.",
              },
              {
                title: "Front Desk Help",
                text: "The front desk can help with inquiries, holidays, closures, and general gym information.",
              },
              {
                title: "Trainer Support",
                text: "Trainers are helpful and ready to guide members on what to do next in the gym.",
              },
              {
                title: "Member Experience",
                text: "A clean facility, helpful staff, and simple policies make the gym easier to use every day.",
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.45 }}
                className="p-6 bg-[#f8fbf3] border-2 border-gray-100 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all"
              >
                <div className="w-11 h-11 bg-primary text-white flex items-center justify-center font-black text-sm mb-4">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="text-lg font-display font-black uppercase tracking-wider text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-gray-600 font-medium text-sm leading-relaxed">
                  {item.text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════ YOUR FIRST SESSION IS FREE ═════════════════ */}
      <section className="py-28 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute -top-20 -left-20 w-96 h-96 rounded-full bg-white" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-white" />
        </div>
        <div className="container relative mx-auto px-4 md:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-white/70 font-black uppercase tracking-[0.3em] text-xs mb-5">
              Baner's #1 Gym Since 2012
            </p>
            <h2 className="text-5xl md:text-7xl lg:text-8xl font-display font-black uppercase tracking-tighter text-white leading-none mb-6">
              Your First
              <br />
              Session Is <span className="text-gray-950">Free.</span>
            </h2>
            <p className="text-white/75 font-medium text-lg max-w-xl mx-auto mb-10 leading-relaxed">
              No commitment. No payment. Walk in, meet our trainers, experience
              the facility — and decide if Dotfit is right for you.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                disabled={isSubmitting}
                onClick={(event) => bookPlan("Free Trial", event.detail === 0)}
                className="h-16 px-12 bg-gray-950 hover:bg-gray-900 text-white font-black uppercase tracking-widest text-sm transition-colors shadow-2xl"
              >
                Book Your Free Trial
              </button>
              <a
                href="https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!%20I%27d%20like%20to%20book%20a%20free%20trial%20session."
                target="_blank"
                rel="noopener noreferrer"
                className="h-16 px-12 bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-black uppercase tracking-widest text-sm transition-colors flex items-center justify-center gap-3"
              >
                <MessageCircle className="w-5 h-5" /> WhatsApp Now
              </a>
            </div>
            <div className="flex flex-wrap justify-center gap-8 mt-12">
              {[
                { val: "Free", label: "Trial Session" },
                { val: "30 min", label: "Response Time" },
                { val: "₹10,000", label: "Annual Plan" },
                { val: "4–10 PM", label: "Evening Hours" },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl font-display font-black text-white">
                    {s.val}
                  </div>
                  <div className="text-white/80 text-xs font-bold uppercase tracking-widest mt-0.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ════════════════════ HOW IT WORKS ══════════════════════════════ */}
      <section className="py-20 bg-white border-t border-gray-100">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Zero Friction
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tighter mt-2 text-gray-900">
              Start in <span className="text-primary">3 Easy Steps</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100 border border-gray-100 max-w-4xl mx-auto">
            {[
              {
                step: "01",
                title: "Book Your Slot",
                desc: "Fill the form below, WhatsApp, or call +91 95272 37213. Takes under 60 seconds.",
                icon: <CalendarCheck className="w-7 h-7" />,
              },
              {
                step: "02",
                title: "We Call You Back",
                desc: "Our team confirms your free trial slot within 30 minutes and sends you directions via WhatsApp.",
                icon: <Phone className="w-7 h-7" />,
              },
              {
                step: "03",
                title: "Walk In — For Free",
                desc: "Come in at your chosen time. No payment, no pressure — meet the team and try the full facility.",
                icon: <Check className="w-7 h-7" />,
              },
            ].map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative flex flex-col items-center text-center p-10"
              >
                <div className="absolute top-4 right-4 text-6xl font-display font-black text-gray-50 leading-none select-none">
                  {s.step}
                </div>
                <div className="relative w-16 h-16 bg-primary/10 border-2 border-primary/20 flex items-center justify-center mb-5 text-primary z-10">
                  {s.icon}
                </div>
                <h3 className="text-lg font-display font-black uppercase tracking-wider text-gray-900 mb-3 relative z-10">
                  {s.title}
                </h3>
                <p className="text-gray-500 font-medium text-sm leading-relaxed relative z-10">
                  {s.desc}
                </p>
              </motion.div>
            ))}
          </div>
          <div className="flex justify-center mt-10">
            <button
              onClick={(event) => scrollTo("contact", event.detail === 0)}
              className="h-14 px-12 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest text-sm transition-colors shadow-lg shadow-primary/20"
            >
              Get Started →
            </button>
          </div>
        </div>
      </section>

      {/* ════════════════════ CONTACT FORM ══════════════════════════════ */}
      <section
        id="contact"
        className="border-t-2 border-gray-100 bg-white py-20 md:py-28"
      >
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-2xl mx-auto">
            <span className="text-primary font-black text-xs uppercase tracking-widest">
              Free Trial Available
            </span>
            <h2 tabIndex={-1} className="text-4xl md:text-5xl font-display font-black uppercase tracking-tighter mt-2 mb-4 text-gray-900">
              Start Your <span className="text-primary">Journey</span>
            </h2>
            <p className="text-gray-500 mb-8 font-medium text-sm leading-relaxed">
              Fill the form below — our team responds within 30 minutes. Or
              WhatsApp/call +91 95272 37213 directly.
            </p>
            {formDone ? (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#f8fbf3] border-2 border-primary/20 p-8"
              >
                <div className="w-14 h-14 bg-primary flex items-center justify-center mb-5">
                  <Check className="w-7 h-7 text-white" />
                </div>
                <h3 ref={resultHeading} tabIndex={-1} className="text-2xl font-display font-black uppercase tracking-tight text-gray-900 mb-1">
                  You're In{submittedName ? `, ${submittedName}` : ""}!
                </h3>
                <p className="text-gray-500 text-sm font-medium mb-1">
                  Request received for{" "}
                  <span className="font-black text-gray-900">
                    {submittedPlan || "Free Trial"}
                  </span>
                  .
                </p>
                <p className="text-primary font-black text-xs uppercase tracking-widest mb-6">
                  We'll call you within 30 minutes.
                </p>
                <div className="space-y-3 mb-6">
                  {submittedPlan === "Free Trial" && [
                    "Our team will call to confirm your trial slot",
                    "You'll get a WhatsApp with directions & what to bring",
                    "Walk in, meet the trainers — no payment needed",
                  ].map((step, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 bg-primary text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-gray-600 text-sm font-medium leading-snug">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <a
                    href={whatsappFollowUpUrl(submittedPlan)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-12 bg-[#25D366] text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-[#22c55e] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp Now
                  </a>
                  <a
                    href="tel:+919527237213"
                    className="flex-1 h-12 bg-gray-900 text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors"
                  >
                    <Phone className="w-4 h-4" /> Call Us
                  </a>
                </div>
                <button
                  onClick={returnToForm}
                  className="mt-4 text-xs text-gray-600 hover:text-gray-900 font-medium underline underline-offset-2 w-full text-center"
                >
                  Submit another request
                </button>
              </motion.div>
            ) : handoffUrl ? (
              <div className="bg-[#f8fbf3] border-2 border-primary/20 p-8" role="status">
                <h3 ref={resultHeading} tabIndex={-1} className="text-2xl font-display font-black uppercase tracking-tight text-gray-900 mb-2">
                  Send this on WhatsApp
                </h3>
                <p className="text-gray-600 text-sm font-medium mb-6">
                  We could not confirm your request. You can send the same details to the gym on WhatsApp.
                </p>
                <a
                  href={handoffUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 bg-[#25D366] text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-[#22c55e] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> Send on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={returnToForm}
                  className="mt-4 text-xs text-gray-600 hover:text-gray-900 font-medium underline underline-offset-2 w-full text-center"
                >
                  Back to the form
                </button>
              </div>
            ) : (
              <Form {...form}>
                <form
                  ref={contactForm}
                  noValidate
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-5"
                >
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase tracking-widest text-xs font-black text-gray-700">
                          Full Name
                        </FormLabel>
                        <FormControl>
                            <Input
                            placeholder="Your Full Name"
                            autoComplete="name"
                            className="rounded-none border-gray-200 focus-visible:ring-primary h-12 bg-white text-gray-900"
                            {...field}
                            disabled={isSubmitting}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="uppercase tracking-widest text-xs font-black text-gray-700">
                            Phone / WhatsApp
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel"
                              placeholder="+91 98765 43210"
                              className="rounded-none border-gray-200 focus-visible:ring-primary h-12 bg-white text-gray-900"
                              {...field}
                              disabled={isSubmitting}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="uppercase tracking-widest text-xs font-black text-gray-700">
                            Email
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              autoComplete="email"
                              placeholder="you@example.com"
                              className="rounded-none border-gray-200 focus-visible:ring-primary h-12 bg-white text-gray-900"
                              {...field}
                              disabled={isSubmitting}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="plan"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase tracking-widest text-xs font-black text-gray-700">
                          I'm Interested In
                        </FormLabel>
                        <Select
                          disabled={isSubmitting}
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="rounded-none border-gray-200 focus:ring-primary h-12 bg-white text-gray-900">
                              <SelectValue placeholder="Select a plan or inquiry" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent
                            position="item-aligned"
                            className="rounded-none border-gray-200"
                            onCloseAutoFocus={() => { planPointer.current = null; }}
                          >
                            {inquiryOptions.map((v) => (
                              <SelectItem
                                key={v}
                                value={v}
                                onPointerMove={(event) => {
                                  if (event.pointerType !== "mouse") return;
                                  // WebKit can repeat the same coordinates as keyboard scrolling moves the list.
                                  const { clientX: x, clientY: y } = event;
                                  const previous = planPointer.current;
                                  planPointer.current = { x, y };
                                  if (previous?.x === x && previous.y === y && document.activeElement?.matches(":focus-visible")) {
                                    event.preventDefault();
                                  }
                                }}
                                onPointerLeave={(event) => {
                                  if (event.currentTarget.matches(":focus-visible")) event.preventDefault();
                                }}
                              >
                                {v === "Free Trial"
                                  ? "Free Trial (No payment required)"
                                  : v}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase tracking-widest text-xs font-black text-gray-700">
                          Message (Optional)
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            disabled={isSubmitting}
                            placeholder="Goals, preferred batch timing, any health conditions..."
                            className="rounded-none border-gray-200 focus-visible:ring-primary min-h-[90px] resize-none bg-white text-gray-900"
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            onChange={field.onChange}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.formState.errors.root?.server?.message && (
                    <div role="alert" className="border-l-4 border-red-600 bg-red-50 p-3 text-sm text-red-900">
                      <p className="font-bold">Submission failed</p>
                      <p>{form.formState.errors.root.server.message}</p>
                    </div>
                  )}
                  <Button
                    type="submit"
                    className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-none uppercase tracking-widest font-black text-sm shadow-lg shadow-primary/20"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Sending..."
                      : "Submit — Get Callback Within 30 Mins"}
                  </Button>
                  <div className="flex gap-3 pt-2">
                    <a
                      href="tel:+919527237213"
                      className="flex-1 h-11 border-2 border-gray-200 hover:border-primary flex items-center justify-center gap-2 text-gray-600 hover:text-primary transition-all font-black uppercase tracking-widest text-xs"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Now
                    </a>
                    <a
                      href={whatsappInquiryUrl(selectedPlan)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-11 bg-[#25D366] hover:bg-[#22c55e] flex items-center justify-center gap-2 text-white font-black uppercase tracking-widest text-xs transition-all"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                </form>
              </Form>
            )}
          </div>
        </div>
      </section>

      {/* ════════════════════ MAP ═══════════════════════════════════════ */}
      <section className="bg-gray-950 text-white">
        <div className="h-[420px] border-y border-white/5">
          <iframe
            title="Dotfit Fitness Location — Baner, Pune"
            src="https://maps.google.com/maps?q=Dotfit+Fitness,+136+Srushti+Elegance,+Old+Baner-Balewadi+Road,+Baner,+Pune+411045&t=&z=17&ie=UTF8&iwloc=B&output=embed"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* ════════════════════ FIND US ════════════════════════════════════ */}
      <section id="location" className="scroll-mt-6 bg-gray-950 text-white">
        <div className="container mx-auto px-4 md:px-6 py-16">
          <div className="max-w-3xl mx-auto">
            <h2 tabIndex={-1} className="text-3xl font-display font-black uppercase tracking-wider mb-8 border-b border-white/10 pb-5">
              Find Us
            </h2>
            <div className="space-y-6 mb-8">
              {[
                {
                  icon: <MapPin className="w-4 h-4 text-primary" />,
                  label: "Address",
                  content: (
                    <>
                      136/1, 5th Floor, Srushti Elegance
                      <br />
                      Old Baner-Balewadi Rd, near Salt Hotel
                      <br />
                      Balewadi Phata, Baner, Pune – 411045
                      <br />
                      <a
                        href="https://maps.app.goo.gl/kCSULHGjGmG2Nb44r"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-primary text-xs font-bold hover:underline"
                      >
                        Open in Google Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  ),
                },
                {
                  icon: <Clock className="w-4 h-4 text-primary" />,
                  label: "Timings",
                  content: (
                    <>
                      <strong>Mon – Sat:</strong> 6:00 AM – 12:00 PM &amp; 4:00
                      PM – 10:00 PM
                      <br />
                      12:00–2:00 PM Rest · 2:00–4:00 PM Trainer Workout
                      <br />
                      <span className="text-white/80">
                        Sunday: 6:00 AM – 12:00 PM only
                      </span>
                    </>
                  ),
                },
                {
                  icon: <Phone className="w-4 h-4 text-primary" />,
                  label: "Phone / WhatsApp",
                  content: (
                    <a
                      href="tel:+919527237213"
                      className="text-white/75 font-medium text-sm hover:text-primary transition-colors"
                    >
                      +91 95272 37213
                    </a>
                  ),
                },
                {
                  icon: <Mail className="w-4 h-4 text-primary" />,
                  label: "Email",
                  content: (
                    <a
                      href="mailto:Support@dotfitfitness.in"
                      className="text-white/75 font-medium text-sm hover:text-primary transition-colors"
                    >
                      Support@dotfitfitness.in
                    </a>
                  ),
                },
              ].map((item, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-8 h-8 bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-primary font-black text-xs uppercase tracking-widest mb-2">
                      {item.label}
                    </div>
                    <div className="text-white/75 font-medium text-sm leading-relaxed">
                      {item.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-6">
              <div className="text-primary font-black text-xs uppercase tracking-widest mb-3">
                Follow Dotfit
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <a
                  href="https://www.instagram.com/dotfitfitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 border border-white/10 flex items-center justify-center text-white/80 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://www.facebook.com/DotfitFitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 border border-white/10 flex items-center justify-center text-white/80 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="https://wa.me/919527237213?text=Hi%20Dotfit%20Fitness!"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-9 h-9 border border-white/10 flex items-center justify-center text-white/80 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href="https://www.linkedin.com/company/dotfit-fitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 border border-white/10 flex items-center justify-center text-white/80 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href="https://maps.app.goo.gl/kCSULHGjGmG2Nb44r"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Google Maps"
                  className="w-9 h-9 border border-white/10 flex items-center justify-center text-white/80 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <MapPin className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════ FOOTER ════════════════════════════════════ */}
      <footer className="bg-gray-950 text-white border-t border-white/5 pb-28 md:pb-0">
        <div className="container mx-auto px-4 md:px-6 py-10">
          <div className="flex justify-center">
            <p className="text-white/75 text-xs font-bold uppercase tracking-widest">
              © 2026 Dotfit Fitness. All Rights Reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
