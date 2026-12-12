import { useNavigate } from "react-router-dom";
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
      title="Make room for more."
      description="Create an account to find your next live experience."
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
