import { NotFoundSecret } from "@/components/fun/not-found-secret";
import { InteractiveNotFound } from "@/components/fun/interactive-not-found";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-8">
      <NotFoundSecret />
      <InteractiveNotFound />
    </div>
  );
}
