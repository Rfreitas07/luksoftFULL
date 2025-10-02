'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminService, formatUtils } from '@/lib/api';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import {
  User,
  Save,
  X,
  ArrowLeft,
  Calendar,
  Phone,
  MapPin,
  Building,
  Briefcase,
  Mail,
  MessageCircle,
  Shield
} from 'lucide-react';
import styles from './page.module.css';

export default function NewUserPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'user' as 'admin' | 'user',
    birthDate: '',
    cpf: '',
    whatsapp: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    department: '',
    position: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router]);

  const formatCPFInput = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatCEPInput = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    return cleaned.replace(/(\d{5})(\d{3})/, '$1-$2');
  };

  const formatPhoneInput = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 10) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    } else {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('Nome é obrigatório');
      return false;
    }

    if (!formData.email.trim()) {
      setError('Email é obrigatório');
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Email inválido');
      return false;
    }

    if (!formData.phone.trim()) {
      setError('Telefone é obrigatório');
      return false;
    }

    const phoneClean = formData.phone.replace(/\D/g, '');
    if (phoneClean.length < 10) {
      setError('Telefone inválido');
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    setError('');

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      // Limpar dados vazios
      const cleanData: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone,
        role: formData.role,
      };

      // Adicionar campos opcionais apenas se preenchidos
      if (formData.birthDate) cleanData.birthDate = formData.birthDate;
      if (formData.cpf) cleanData.cpf = formData.cpf.replace(/\D/g, '');
      if (formData.whatsapp) cleanData.whatsapp = formData.whatsapp;
      if (formData.street) cleanData.street = formData.street.trim();
      if (formData.city) cleanData.city = formData.city.trim();
      if (formData.state) cleanData.state = formData.state.trim();
      if (formData.zipCode) cleanData.zipCode = formData.zipCode.replace(/\D/g, '');
      if (formData.department) cleanData.department = formData.department.trim();
      if (formData.position) cleanData.position = formData.position.trim();

      await adminService.createUser(cleanData);

      alert('Usuário criado com sucesso! Senha padrão: 123456');
      router.push('/admin/users');

    } catch (error: any) {
      setError(error.response?.data?.message || 'Erro ao criar usuário');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !user || user.role !== 'admin') {
    return (
      <DashboardLayout userRole="admin">
        <div className={styles.loading}>Carregando...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Cadastrar Novo Usuário</h1>
            <p>Preencha os dados do novo usuário. Senha padrão: 123456. Usuário: email cadastrado.</p>
          </div>
          <button onClick={() => router.push('/admin/users')} className={styles.backButton}>
            <ArrowLeft size={20} />
            Voltar para Lista
          </button>
        </div>

        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}

        <div className={styles.formCard}>
          {/* Informações Pessoais */}
          <div className={styles.section}>
            <h2>
              <User size={25} />
              Informações Pessoais
            </h2>

            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label>Nome Completo *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className={styles.input}
                  placeholder="Ex: João Silva"
                  required
                />
              </div>

              <div className={styles.field}>
                <label>
                  <Mail size={20} />
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={styles.input}
                  placeholder="usuario@exemplo.com"
                  required
                />
              </div>

              <div className={styles.field}>
                <label>
                  <Calendar size={20} />
                  Data de Nascimento
                </label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => handleInputChange('birthDate', e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label>CPF</label>
                <input
                  type="text"
                  value={formData.cpf ? formatCPFInput(formData.cpf) : ''}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    if (cleaned.length <= 11) {
                      handleInputChange('cpf', cleaned);
                    }
                  }}
                  className={styles.input}
                  placeholder="000.000.000-00"
                  maxLength={14}
                />
              </div>
            </div>
          </div>

          {/* Contato */}
          <div className={styles.section}>
            <h2>
              <Phone size={25} />
              Contato
            </h2>

            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label>
                  <Phone size={20} />
                  Telefone *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => {
                    const formatted = formatPhoneInput(e.target.value);
                    handleInputChange('phone', formatted);
                  }}
                  className={styles.input}
                  placeholder="(11) 99999-9999"
                  maxLength={15}
                  required
                />
              </div>

              <div className={styles.field}>
                <label>
                  <MessageCircle size={20} />
                  WhatsApp
                </label>
                <input
                  type="tel"
                  value={formData.whatsapp}
                  onChange={(e) => {
                    const formatted = formatPhoneInput(e.target.value);
                    handleInputChange('whatsapp', formatted);
                  }}
                  className={styles.input}
                  placeholder="(11) 99999-9999"
                  maxLength={15}
                />
              </div>
            </div>
          </div>

          {/* Endereço */}
          <div className={styles.section}>
            <h2>
              <MapPin size={25} />
              Endereço
            </h2>

            <div className={styles.fieldsGrid}>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label>Rua/Avenida</label>
                <input
                  type="text"
                  value={formData.street}
                  onChange={(e) => handleInputChange('street', e.target.value)}
                  className={styles.input}
                  placeholder="Ex: Rua das Flores, 123"
                />
              </div>

              <div className={styles.field}>
                <label>Cidade</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  className={styles.input}
                  placeholder="Ex: São Paulo"
                />
              </div>

              <div className={styles.field}>
                <label>Estado</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();
                    if (value.length <= 2) {
                      handleInputChange('state', value);
                    }
                  }}
                  className={styles.input}
                  placeholder="SP"
                  maxLength={2}
                />
              </div>

              <div className={styles.field}>
                <label>CEP</label>
                <input
                  type="text"
                  value={formData.zipCode ? formatCEPInput(formData.zipCode) : ''}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    if (cleaned.length <= 8) {
                      handleInputChange('zipCode', cleaned);
                    }
                  }}
                  className={styles.input}
                  placeholder="00000-000"
                  maxLength={9}
                />
              </div>
            </div>
          </div>

          {/* Informações Profissionais */}
          <div className={styles.section}>
            <h2>
              <Building size={25} />
              Informações Profissionais
            </h2>

            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label>
                  <Building size={20} />
                  Departamento
                </label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => handleInputChange('department', e.target.value)}
                  className={styles.input}
                  placeholder="Ex: Desenvolvimento"
                />
              </div>

              <div className={styles.field}>
                <label>
                  <Briefcase size={20} />
                  Cargo
                </label>
                <input
                  type="text"
                  value={formData.position}
                  onChange={(e) => handleInputChange('position', e.target.value)}
                  className={styles.input}
                  placeholder="Ex: Desenvolvedor Frontend"
                />
              </div>
            </div>
          </div>

          {/* Role */}
          <div className={styles.section}>
            <h2>
              <Shield size={25} />
              Permissões
            </h2>

            <div className={styles.field}>
              <label>Tipo de Usuário *</label>
              <div className={styles.radioGroup}>
                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="role"
                    value="user"
                    checked={formData.role === 'user'}
                    onChange={(e) => handleInputChange('role', e.target.value)}
                  />
                  <span>Usuário Comum</span>
                  <small>Acesso padrão ao sistema</small>
                </label>

                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={formData.role === 'admin'}
                    onChange={(e) => handleInputChange('role', e.target.value)}
                  />
                  <span>Administrador</span>
                  <small>Acesso total e gestão de usuários</small>
                </label>
              </div>
            </div>
          </div>

          {/* Botões */}
          <div className={styles.actions}>
            <button
              onClick={handleSave}
              className={styles.saveButton}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <div className={styles.spinner}></div>
                  Criando...
                </>
              ) : (
                <>
                  <Save size={20} />
                  Criar Usuário
                </>
              )}
            </button>

            <button
              onClick={() => router.push('/admin/users')}
              className={styles.cancelButton}
              disabled={isSaving}
            >
              <X size={20} />
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}