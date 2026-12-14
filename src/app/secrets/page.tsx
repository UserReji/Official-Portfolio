import type { Metadata } from "next";
import { SecretsVault } from "@/components/fun/secrets-vault";

export const metadata: Metadata = {
  title: "Secrets Vault",
  description: "Hidden achievements, cosmetic rewards, and arcade lounge.",
  robots: { index: false, follow: false },
};

export default function SecretsPage() {
  return <SecretsVault />;
}
