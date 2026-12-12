import { Link, useNavigate } from "react-router-dom";
import { AuthForm } from "../components/auth/AuthForm.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { AuthLayout } from "../layouts/AuthLayout.jsx";

export default function Register() {
  const navigate = useNavigate();
  const { busy, createAccount, error, message } = useAuth();

  async function handleSubmit(values, formElement) {
    if (await createAccount(values)) {
      formElement.reset();
      navigate("/login");
    }
  }

  return (
    <AuthLayout
      eyebrow="YOUR NEXT CHAPTER"
      title="Make room for more."
      description="Create an account to find your next live experience."
      footer={(
        <p>
          Already have an account?{" "}
          <Link className="font-medium text-fora-purple underline underline-offset-4" to="/login">
            Log in
          </Link>
        </p>
      )}
    >
      <AuthForm
        busy={busy}
        error={error}
        isRegister
        message={message}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
}
