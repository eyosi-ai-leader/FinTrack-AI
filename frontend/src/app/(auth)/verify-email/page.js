import { Suspense } from "react";
import VerifyEmail from "@/features/auth/VerifyEmail";

export const metadata = { title: "Verify email | FinTrack" };

export default function Page() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}