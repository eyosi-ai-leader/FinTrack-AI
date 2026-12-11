import { Suspense } from "react";
import ResetPasswordForm from "@/features/auth/ResetPasswordForm";

export const metadata = { title: "Reset password | FinTrack" };

export default function Page() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}