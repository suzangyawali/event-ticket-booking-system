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
      title="Good to see you."
      description="Sign in and get back to the moments that matter."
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
