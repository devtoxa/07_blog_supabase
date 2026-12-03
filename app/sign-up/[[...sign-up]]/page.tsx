import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <Suspense>
        <SignUp />
      </Suspense>
    </div>
  );
}
