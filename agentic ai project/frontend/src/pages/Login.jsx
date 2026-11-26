import BrandLogo from "@/components/BrandLogo";
import {LoginForm} from "../components/login-form";

function Login() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#f7f3ed] px-4 py-12 text-[#352d28]">
      {/* Background Effects */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 w-full max-w-lg">
        {/* Brand */}
        <div className="mb-7 flex flex-col items-center text-center">
          <BrandLogo className="h-auto w-[190px]" />
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-[#e5d9cd] bg-[#fffdfa] p-6 shadow-[0_12px_32px_rgba(83,57,40,0.07)] sm:p-9">
          <LoginForm />
        </div>

        {/* Footer */}
     

        <p className="mt-8 text-center text-xs text-[#887b71]">
          AI agents that connect, reason, and act.
        </p>
      </div>
    </main>
  );
}

export default Login;
