import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { AuthLayout } from "../layouts/AuthLayout.jsx";
import { AuthForm } from "../components/auth/AuthForm.jsx";

export default function Login() {
  const { busy, error, message, signIn } = useAuth();

  async function handleSubmit(values) {
    await signIn(values);
  }

  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Good to see you."
      description="Sign in and get back to the moments that matter."
      footer={(
        <p>
          New to Fora?{" "}
          <Link className="font-medium text-fora-purple underline underline-offset-4" to="/register">
            Create an account
          </Link>
        </p>
      )}
    >
      <AuthForm
        busy={busy}
        error={error}
        isRegister={false}
        message={message}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
}
