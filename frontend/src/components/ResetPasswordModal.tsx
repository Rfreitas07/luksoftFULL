"use client";

import { useState } from "react";
import { X, Mail, Lock, Key, CheckCircle } from "lucide-react";
import { authService } from "@/lib/api";
import { ApiError } from "@/types";
import styles from "./ResetPasswordModal.module.css";
import Image from "next/image";
interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ModalStep = 'initial' | 'token-generated' | 'token-validated' | 'password-changed';

export default function ResetPasswordModal({ isOpen, onClose }: ResetPasswordModalProps) {
  const [step, setStep] = useState<ModalStep>('initial');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Form data
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const resetForm = () => {
    setStep('initial');
    setEmail('');
    setToken('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage('');
    setIsLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleGenerateToken = async () => {
    if (!email.trim()) {
      setErrorMessage('Email é obrigatório');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await authService.forgotPassword(email);
      
      // Exibir token no console
      console.log("=".repeat(80));
      console.log("🔑 TOKEN DE RECUPERAÇÃO DE SENHA");
      console.log("=".repeat(80));
      console.log("Email:", email);
      console.log("Token:", response.resetToken);
      console.log("Expira:", new Date(response.expiresAt).toLocaleString());
      console.log("=".repeat(80));
      
      setStep('token-generated');
      setErrorMessage('');
    } catch (error) {
      const apiError = error as ApiError;
      setErrorMessage(apiError.response?.data?.message || 'Erro ao gerar token');
    } finally {
      setIsLoading(false);
    }
  };

  const handleValidateToken = async () => {
    if (!token.trim()) {
      setErrorMessage('Token é obrigatório');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      await authService.validateResetToken(token);
      setStep('token-validated');
      setErrorMessage('');
    } catch (error) {
      const apiError = error as ApiError;
      const message = apiError.response?.data?.message || 'Token inválido ou expirado';
      setErrorMessage(message);
      
      if (message.includes('expirado')) {
        setStep('initial');
        setToken('');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePassword = async () => {
    if (!newPassword || !confirmPassword) {
      setErrorMessage('Preencha todos os campos de senha');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Senhas não coincidem');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('Senha deve ter pelo menos 8 caracteres');
      return;
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
      setErrorMessage('Senha deve conter pelo menos letras e números');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      await authService.resetPassword({
        token,
        newPassword
      });
      
      setStep('password-changed');
      
      setTimeout(() => {
        handleClose();
      }, 2000);
      
    } catch (error) {
      const apiError = error as ApiError;
      setErrorMessage(apiError.response?.data?.message || 'Erro ao alterar senha');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles["modal-overlay"]}>
      <div className={styles["modal-content"]}>
        <div className={styles.containerImagem}>
          
            <Image 
              src="/forgot-password.jpg" 
              alt="Recuperar senha" 
              width={500} 
              height={200}
              className={styles.imagem}
               style={{ objectFit: 'contain' }}
            />
          </div>
          <button onClick={handleClose} className={styles["close-button"]}>
            <X size={25} />
          </button>
        <div className={styles["modal-header"]}>
          <h2>Redefinir Senha</h2>
          
        </div>

        <div className={styles["modal-body"]}>
          <div className={styles["form-group"]}>
            <label htmlFor="email">Email</label>
            <div className={styles["input-wrapper"]}>
              <Mail className={styles["input-icon"]} size={15} />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={step !== 'initial'}
                placeholder="Digite seu email"
                className={`${styles.input} ${step !== 'initial' ? styles.disabled : ''}`}
              />
            </div>
          </div>

          <button
            onClick={handleGenerateToken}
            disabled={step !== 'initial' || isLoading}
            className={`${styles["btn-primary"]} ${step !== 'initial' ? styles.disabled : ''}`}
          >
            {isLoading && step === 'initial' ? 'Gerando...' : 'Gerar Token'}
          </button>
          {step !== 'initial' && (
            <div className={`${styles["step-indicator"]} ${styles.success}`}>
              <CheckCircle size={16} />
              Token gerado! Verifique o console (F12) e copie o token.
            </div>
          )}

          <div className={styles["form-group"]}>
            <label htmlFor="token">Cole o Token</label>
            <div className={styles["input-wrapper"]}>
              <Key className={styles["input-icon"]} size={15} />
              <input
                id="token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                disabled={step === 'initial' || step === 'password-changed'}
                placeholder="Cole aqui o token do console"
                className={`${styles.input} ${step === 'initial' || step === 'password-changed' ? styles.disabled : ''}`}
              />
            </div>
          </div>

          <button
            onClick={handleValidateToken}
            disabled={step === 'initial' || step === 'password-changed' || isLoading}
            className={`${styles["btn-secondary"]} ${step === 'initial' || step === 'password-changed' ? styles.disabled : ''}`}
          >
            {isLoading && step === 'token-generated' ? 'Validando...' : 'Validar Token'}
          </button>

          {step === 'token-validated' && (
            <div className={`${styles["step-indicator"]} ${styles.success}`}>
              <CheckCircle size={15} />
              Token válido! Agora defina sua nova senha.
            </div>
          )}

          <div className={styles["form-group"]}>
            <label htmlFor="newPassword">Nova Senha</label>
            <div className={styles["input-wrapper"]}>
              <Lock className={styles["input-icon"]} size={15} />
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={step !== 'token-validated'}
                placeholder="Digite sua nova senha"
                className={`${styles.input} ${step !== 'token-validated' ? styles.disabled : ''}`}
              />
            </div>
          </div>

          <div className={styles["form-group"]}>
            <label htmlFor="confirmPassword">Confirmar Nova Senha</label>
            <div className={styles["input-wrapper"]}>
              <Lock className={styles["input-icon"]} size={15} />
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={step !== 'token-validated'}
                placeholder="Confirme sua nova senha"
                className={`${styles.input} ${step !== 'token-validated' ? styles.disabled : ''}`}
              />
            </div>
          </div>
          {step === 'token-validated' && (
            <div className={styles["password-requirements"]}>
              <h4>Requisitos da senha:</h4>
              <ul>
                <li>Mínimo 8 caracteres</li>
                <li>Pelo menos 1 letra</li>
                <li>Pelo menos 1 número</li>
              </ul>
            </div>
          )}
          <button
            onClick={handleSavePassword}
            disabled={step !== 'token-validated' || isLoading}
            className={`${styles["btn-success"]} ${step !== 'token-validated' ? styles.disabled : ''}`}
          >
            {isLoading && step === 'token-validated' ? 'Salvando...' : 'Salvar Nova Senha'}
          </button>

          {step === 'password-changed' && (
            <div className={`${styles["step-indicator"]} ${styles.success} ${styles.final}`}>
              <CheckCircle size={15} />
              Senha alterada com sucesso! Fechando modal...
            </div>
          )}

          {errorMessage && (
            <div className={styles["error-message"]}>
              {errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}