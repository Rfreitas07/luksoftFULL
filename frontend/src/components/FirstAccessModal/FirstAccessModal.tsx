'use client';

import { useState } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, X } from 'lucide-react';
import { authService } from '@/lib/api';
import { useRouter } from 'next/navigation';
import styles from './FirstAccessModal.module.css';

import Image from "next/image";
interface FirstAccessModalProps {
  onSuccess: () => void;
}

export default function FirstAccessModal({ onSuccess }: FirstAccessModalProps) {
  const router = useRouter();
  const [passwordData, setPasswordData] = useState({
    currentPassword: '123456',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [isChanging, setIsChanging] = useState(false);

  const handleChangePassword = async () => {
    setPasswordError('');

    // Validações
    if (!passwordData.newPassword) {
      setPasswordError('Nova senha é obrigatória');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError('Nova senha deve ter pelo menos 8 caracteres');
      return;
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d)/.test(passwordData.newPassword)) {
      setPasswordError('Nova senha deve conter letras e números');
      return;
    }

    if (passwordData.newPassword === '123456') {
      setPasswordError('Nova senha não pode ser "123456"');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Senhas não coincidem');
      return;
    }

    setIsChanging(true);

    try {
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
        isFirstAccess: true
      });

      alert('Senha alterada com sucesso! Redirecionando...');
      onSuccess();
      
      setTimeout(() => {
        router.push('/loading');
      }, 500);
      
    } catch (error: any) {
      setPasswordError(error.response?.data?.message || 'Erro ao alterar senha');
    } finally {
      setIsChanging(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <Image
                src="/forgot-password.jpg"
                alt="forgot-password"
                width={750}
                height={100}
                priority
                className={styles.imageForgot}
                />
                <button
    type="button"
    onClick={onSuccess}
    className={styles.closeButton}
    aria-label="Fechar"
  >
    <X size={24} />
  </button>
        <div className={styles.header}>
          
          <Lock size={22} className={styles.icon} />
          <h2>Primeiro Acesso</h2>
          <p>Por segurança, altere sua senha padrão</p>
        </div>

        <div className={styles.content}>
          {/* Senha Atual (readonly) */}
          <div className={styles.field}>
            <label>Senha Atual</label>
            <div className={styles.passwordInputWrapper}>
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={passwordData.currentPassword}
                readOnly
                className={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className={styles.eyeButton}
              >
                {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <small>Sua senha padrão de primeiro acesso</small>
          </div>

          {/* Nova Senha */}
          <div className={styles.field}>
            <label>Nova Senha *</label>
            <div className={styles.passwordInputWrapper}>
              <input
                type={showNewPassword ? "text" : "password"}
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                className={styles.input}
                placeholder="Digite sua nova senha"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className={styles.eyeButton}
              >
                {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {passwordData.newPassword && passwordData.newPassword.length < 8 && (
              <small className={styles.fieldError}>Mínimo 8 caracteres</small>
            )}
            {passwordData.newPassword && passwordData.newPassword.length >= 8 && (
              <small className={styles.fieldInfo}>Mínimo 8 caracteres, letras e números</small>
            )}
          </div>

          {/* Confirmar Senha */}
          <div className={styles.field}>
            <label>Confirmar Nova Senha *</label>
            <div className={styles.passwordInputWrapper}>
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                className={styles.input}
                placeholder="Confirme sua nova senha"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className={styles.eyeButton}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
              <small className={styles.fieldError}>Senhas não coincidem</small>
            )}
          </div>

          {/* Mensagem de Erro */}
          {passwordError && (
            <div className={styles.errorMessage}>
              <AlertCircle size={20} />
              {passwordError}
            </div>
          )}

          {/* Botão */}
          <button
            onClick={handleChangePassword}
            disabled={isChanging}
            className={styles.submitButton}
          >
            {isChanging ? 'Alterando...' : 'Alterar Senha'}
          </button>
        </div>
      </div>
    </div>
  );
}
