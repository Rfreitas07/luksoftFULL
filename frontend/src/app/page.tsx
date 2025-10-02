"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Mail, Lock, ArrowRight } from "lucide-react";
import styles from "./page.module.css";
import { LoginCredentials, ApiError } from "@/types";

import Image from "next/image";
import { useAuth } from '@/context/AuthContext';
import ResetPasswordModal from '@/components/ResetPasswordModal';
import FirstAccessModal from "@/components/FirstAccessModal/FirstAccessModal";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginStatus, setLoginStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle');
  const [showResetModal, setShowResetModal] = useState(false);
  const [showFirstAccessModal, setShowFirstAccessModal] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginCredentials>();
  
  const { login } = useAuth();

  // LOGIN SIMPLIFICADO
  const onSubmit = async (data: LoginCredentials) => {
    setIsLoading(true);
    setLoginStatus('loading');
    
    try {
      console.log('Iniciando processo de login...');
      const response = await login(data);
      console.log('Login bem-sucedido:', response);

      setLoginStatus('success');
      
      setTimeout(() => {
        const isFirstAccess = Boolean((response.user as any).isFirstAccess);
        console.log('isFirstAccess:', isFirstAccess);
        
        if (isFirstAccess) {
         setShowFirstAccessModal(true);  // ← Mostrar modal
        } else {
          router.push("/loading");
        }
      }, 1000);

    } catch (error) {
      console.error("Erro no login:", error);
      setLoginStatus('error');
      
      const apiError = error as ApiError;
      const errorMessage =
        apiError.response?.data?.message ||
        apiError.message ||
        "Erro ao fazer login. Tente novamente.";
      setError("root", { message: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const renderStatusDisplay = () => {
    if (isLoading) {
      return (
        <div className={styles.statusDisplay}>
          <div className={styles.statusIcon}>
            <Image 
              src="/refresh.png" 
              alt="Carregando" 
              width={55} 
              height={55}
              className={styles.iconLoading}
            />
          </div>
          <div className={styles.statusText}>
            <h3>Carregando...</h3>
            <p>Aguarde, estamos verificando suas credenciais...</p>
          </div>
        </div>
      );
    }
    
    if (errors.root) {
      return (
        <div className={styles.statusDisplay}>
          <div className={styles.statusIcon}>
            <Image 
              src="/erro.png" 
              alt="Erro" 
              width={55} 
              height={55}
              className={styles.iconError}
            />
          </div>
          <div className={styles.statusText}>
            <h3>Erro...</h3>
            <p>Credenciais inválidas. Por favor tente novamente!</p>
          </div>
        </div>
      );
    }
    
    if (loginStatus === 'success') {
      return (
        <div className={styles.statusDisplay}>
          <div className={styles.statusIcon}>
            <Image 
              src="/check.png" 
              alt="Sucesso" 
              width={55} 
              height={55}
              className={styles.iconSuccess}
            />
          </div>
          <div className={styles.statusText}>
            <h3>Sucesso...</h3>
            <p>Login realizado com sucesso! Redirecionando...</p>
          </div>
        </div>
      );
    }
    
    return null;
  };

  return (
    <div className={styles.mainBox}>
      <div className={styles.contentBox}>
        <div className={styles.grid}>
          <div className={styles.container}>
            <div className={styles.logo}>
              <Image
                src="/logoLuktrans.png"
                alt="Logo Luksoft"
                width={1520}
                height={228}
                priority
                className={styles.imageLogo}
              />
            </div>
            <div className={styles.loginCard}>
              <div className={styles.header}>
                <h1 className={styles.title}>Acesse sua conta</h1>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
                <div className={styles.inputGroup}>
                  <div className={styles.inputWrapper}>
                    <Mail className={styles.inputIcon} size={20} />
                    <input
                      type="email"
                      placeholder="Email corporativo"
                      className={`${styles.input} ${
                        errors.email ? styles.inputError : ""
                      }`}
                      {...register("email", {
                        required: "Email é obrigatório",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Email inválido",
                        },
                      })}
                    />
                  </div>
                  {errors.email && (
                    <span className={styles.errorText}>
                      {errors.email.message}
                    </span>
                  )}
                </div>

                <div className={styles.inputGroup}>
                  <div className={styles.inputWrapper}>
                    <Lock className={styles.inputIcon} size={20} />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Senha"
                      className={`${styles.input} ${
                        errors.password ? styles.inputError : ""
                      }`}
                      {...register("password", {
                        required: "Senha é obrigatória",
                        minLength: {
                          value: 6,
                          message: "Senha deve ter pelo menos 6 caracteres",
                        },
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.eyeButton}
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={25} />}
                    </button>
                  </div>
                  {errors.password && (
                    <span className={styles.errorText}>
                      {errors.password.message}
                    </span>
                  )}
                </div>

                {errors.root && (
                  <div className={styles.errorMessage}>{errors.root.message}</div>
                )}
                
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className={styles.forgotButton}
                >
                  Esqueceu a senha?
                </button>
                
                <button
                  type="submit"
                  disabled={isLoading}
                  className={styles.loginButton}
                >
                  {isLoading ? (
                    <div className={styles.spinner} />
                  ) : (
                    <>
                      Entrar
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
              </form>

              {renderStatusDisplay()}
            </div>
          </div>
          <div className={styles.welcome}>
            <h1>Bem vindo(a) a sua intranet !</h1>
          </div>
        </div>
      </div>

      {/* Modal de Reset de Senha */}
      <ResetPasswordModal 
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
      />
      {showFirstAccessModal && (
  <FirstAccessModal onSuccess={() => setShowFirstAccessModal(false)} />
)}
    </div>
  );
}