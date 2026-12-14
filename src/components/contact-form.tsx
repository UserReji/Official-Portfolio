"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { Magnetic } from "@/components/fun/magnetic";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { isValidEmail } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Please enter your name"),
  email: z.string().refine(isValidEmail, "Please enter a valid email"),
  subject: z.string().min(3, "Add a short subject"),
  message: z.string().min(10, "Tell me a bit more (at least 10 characters)"),
});

type FormValues = z.infer<typeof schema>;

type Status = "idle" | "submitting" | "launching" | "success" | "error";

export function ContactForm() {
  const fun = useOptionalFun();
  const motionAllowed = fun?.motionAllowed ?? false;

  const [status, setStatus] = React.useState<Status>("idle");
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const launchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (launchTimerRef.current) {
        clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormValues) => {
    setStatus("submitting");
    setFeedback(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(result?.error ?? "Something went wrong");
      }

      const successMessage =
        result?.message ?? "Thanks! Your message has been sent.";
      reset();

      if (motionAllowed) {
        if (launchTimerRef.current) {
          clearTimeout(launchTimerRef.current);
        }
        setStatus("launching");
        launchTimerRef.current = setTimeout(() => {
          launchTimerRef.current = null;
          setStatus("success");
          setFeedback(successMessage);
        }, 650);
      } else {
        setStatus("success");
        setFeedback(successMessage);
      }
    } catch (err) {
      setStatus("error");
      setFeedback(
        err instanceof Error
          ? err.message
          : "Failed to send. Please email me directly."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1.5">
            Name
          </label>
          <Input
            id="name"
            placeholder="Your name"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-destructive mt-1">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1.5">
            Email
          </label>
          <Input
            id="email"
            type="email"
            placeholder="you@email.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive mt-1">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="block text-sm font-medium mb-1.5">
          Subject
        </label>
        <Input
          id="subject"
          placeholder="What's it about?"
          aria-invalid={!!errors.subject}
          {...register("subject")}
        />
        {errors.subject && (
          <p className="text-xs text-destructive mt-1">
            {errors.subject.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium mb-1.5">
          Message
        </label>
        <Textarea
          id="message"
          rows={6}
          placeholder="Tell me about your project, idea, or just say hi 👋"
          aria-invalid={!!errors.message}
          {...register("message")}
        />
        {errors.message && (
          <p className="text-xs text-destructive mt-1">
            {errors.message.message}
          </p>
        )}
      </div>

      <div className="relative inline-flex w-full sm:w-auto">
        <Magnetic className="w-full sm:w-auto">
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            disabled={status === "submitting" || status === "launching"}
            className="w-full sm:w-auto"
          >
            {status === "submitting" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : status === "launching" ? (
              <>
                <Send className="h-4 w-4 opacity-0" />
                Sent
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Message
              </>
            )}
          </Button>
        </Magnetic>

        <AnimatePresence>
          {status === "launching" && (
            <motion.div
              key="paper-plane-launch"
              aria-hidden="true"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
            >
              <svg
                width="76"
                height="44"
                viewBox="0 0 76 44"
                fill="none"
                className="overflow-visible text-primary -translate-y-5 translate-x-2"
              >
                <motion.path
                  d="M4 38 Q 28 28 66 6"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeDasharray="3 4"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: [0, 1], opacity: [0, 0.9, 0] }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              <motion.svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute left-0 top-0 text-primary"
                initial={{ x: 0, y: 0, rotate: -6, opacity: 0 }}
                animate={{
                  x: [0, 64],
                  y: [0, -34],
                  rotate: [-6, 12],
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >
                <path d="M21 3 10 14" />
                <path d="m21 3-6.5 18a.55.55 0 0 1-1 0L10 14l-7-3.5a.55.55 0 0 1 0-1Z" />
              </motion.svg>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
              status === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }`}
            role="status"
          >
            {status === "success" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
