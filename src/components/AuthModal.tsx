import { useState, type FormEvent } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";

export interface DevviduUser {
  email: string;
  name: string;
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: DevviduUser) => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@") || !trimmedEmail.includes(".")) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    if (mode === "register" && name.trim().length < 2) {
      setError("Masukkan nama lengkap minimal 2 karakter.");
      return;
    }

    const derivedName =
      name.trim() ||
      trimmedEmail
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    setError("");
    onAuthenticated({
      email: trimmedEmail,
      name: derivedName,
    });
  };

  const handleClose = () => {
    setError("");
    onClose();
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-primary-deep/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={handleClose}
    >
      <div
        className="modal-panel relative w-full max-w-md rounded-3xl border border-border bg-white p-6 text-foreground shadow-2xl dark:bg-[#0d221b] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup jendela masuk"
          className="press absolute right-4 top-4 flex size-10 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-5" />
        </button>

        <div className="flex items-center gap-3">
          <BrandLogo className="size-10 shrink-0" />
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold">
              {mode === "login" ? "Masuk ke DEVVIDU" : "Buat Akun DEVVIDU"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Masuk untuk mengakses jadwal sholat, Al-Qur'an, dan pelacak ibadah.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === "login"
                ? "bg-white text-foreground shadow-xs dark:bg-[#0d221b]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === "register"
                ? "bg-white text-foreground shadow-xs dark:bg-[#0d221b]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Daftar Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-foreground">
                Nama Lengkap
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ahmad Fauzi"
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-foreground">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-foreground">
              Kata Sandi
            </label>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 pr-11 text-sm text-foreground outline-none transition-colors focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="press btn-sheen w-full cursor-pointer rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-deep"
          >
            {mode === "login" ? "Masuk ke Dashboard" : "Daftar & Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
