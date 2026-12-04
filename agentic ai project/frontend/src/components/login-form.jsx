
import { cn } from "@/lib/utils";
import { FcGoogle } from "react-icons/fc";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
} from "@/components/ui/field";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { useNavigate } from "react-router-dom";
import { loginApi } from "@/features/auth";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { setUser } from "@/redux/userSlice";

export function LoginForm({ className, ...props }) {

  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
   const dispatch=useDispatch()
  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");

      // Firebase Google Authentication
      const result = await signInWithPopup(auth, googleProvider);

      // Firebase ID token
      const firebaseToken = await result.user.getIdToken();

      // Send token in request body to backend
      const data=await loginApi(firebaseToken);
      dispatch(setUser(data.user))
      // Backend login successful; HttpOnly cookie is set
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="space-y-3 text-center">
          <CardTitle className="text-2xl font-medium tracking-[-0.04em] text-[#352d28]">
            Welcome to AInode
          </CardTitle>

          <CardDescription className="text-sm text-[#706258]">
            Sign in to build and manage your AI agents.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <form>
            <FieldGroup>
              <Field>
                <Button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  variant="outline"
                  type="button"
                  className="h-12 w-full gap-3 rounded-xl border-[#ded1c4] bg-[#fffdfa] text-sm font-medium text-[#352d28] transition hover:border-[#bc7c64] hover:bg-[#eee5db] hover:text-[#352d28]"
                >
                  <FcGoogle />

                  {loading ? "Signing in..." : "Continue with Google"}
                </Button>
              </Field>

              {error && (
                <Field>
                  <p role="alert" className="text-center text-sm text-red-700">
                    {error}
                  </p>
                </Field>
              )}

              <Field>
                <FieldDescription className="pt-3 text-center text-xs leading-6 text-[#76695f]">
                  By continuing, you agree to our{" "}
                  <a
                    href="/terms.html"
                    className="text-[#5f5148] underline underline-offset-4 transition hover:text-[#352d28]"
                  >
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a
                    href="/privacy.html"
                    className="text-[#5f5148] underline underline-offset-4 transition hover:text-[#352d28]"
                  >
                    Privacy Policy
                  </a>
                  .
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
