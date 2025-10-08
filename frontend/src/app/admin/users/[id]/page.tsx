'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
  Shield,
  Key,
  Power
} from 'lucide-react';
import styles from '../../../profile/profile.module.css';

interface UserData {
  id: number;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  birthDate?: string;
  cpf?: string;
  phone?: string;
  whatsapp?: string;
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  department?: string;
  position?: string;
  isActive?: boolean;
  createdAt: string;
}

export default function EditUserPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [userData, setUserData] = useState<UserData | null>(null);
  const [editedData, setEditedData] = useState<any>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      router.push('/dashboard');
      return;
    }

    if (userId) {
      loadUser();
    }
  }, [isLoading, isAuthenticated, user, userId, router]);

  const loadUser = async () => {
    try {
      const data = await adminService.getUserById(Number(userId));
      setUserData(data);
      setEditedData({
        name: data.name,
        email: data.email,
        birthDate: data.birthDate ? data.birthDate.split('T')[0] : '',
        cpf: data.cpf || '',
        phone: data.phone || '',
        whatsapp: data.whatsapp || '',
        street: data.street || '',
        city: data.city || '',
        state: data.state || '',
        zipCode: data.zipCode || '',
        department: data.department || '',
        position: data.position || '',
      });
    } catch (error: any) {
      setError('Erro ao carregar usuário');
    }
  };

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
    setEditedData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setError('');

      const cleanData: any = {};
      Object.keys(editedData).forEach(key => {
        const value = editedData[key];
        if (value && value.trim() !== '') {
          cleanData[key] = value.trim();
        }
      });

      await adminService.updateUser(Number(userId), cleanData);
      alert('Usuário atualizado com sucesso!');
      setIsEditing(false);
      loadUser();
    } catch (error: any) {
      setError(error.response?.data?.message || 'Erro ao atualizar usuário');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (userData) {
      setEditedData({
        name: userData.name,
        email: userData.email,
        birthDate: userData.birthDate ? userData.birthDate.split('T')[0] : '',
        cpf: userData.cpf || '',
        phone: userData.phone || '',
        whatsapp: userData.whatsapp || '',
        street: userData.street || '',
        city: userData.city || '',
        state: userData.state || '',
        zipCode: userData.zipCode || '',
        department: userData.department || '',
        position: userData.position || '',
      });
    }
    setIsEditing(false);
    setError('');
  };

  const handleToggleRole = async () => {
  if (!userData) return;
  const newRole: 'admin' | 'user' = userData.role === 'admin' ? 'user' : 'admin';
  
  if (!confirm(`Alterar role para ${newRole}?`)) return;

  try {
    await adminService.updateUserRole(userData.id, newRole);
    alert('Role alterada com sucesso!');
    loadUser();
  } catch (error: any) {
    alert('Erro ao alterar role');
  }
};

  const handleToggleStatus = async () => {
    if (!userData) return;
    const newStatus = !(userData.isActive ?? false);
    
    if (!confirm(`${newStatus ? 'Ativar' : 'Desativar'} este usuário?`)) return;

    try {
      await adminService.updateUserStatus(userData.id, newStatus);
      alert('Status alterado com sucesso!');
      loadUser();
    } catch (error: any) {
      alert('Erro ao alterar status');
    }
  };

  const handleResetPassword = async () => {
    if (!userData) return;
    
    if (!confirm(`Resetar senha de ${userData.name} para "123456"?`)) return;

    try {
      await adminService.resetUserPassword(userData.id);
      alert('Senha resetada com sucesso!');
    } catch (error: any) {
      alert('Erro ao resetar senha');
    }
  };

  if (isLoading || !user || !userData) {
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
            <h1>Editar Usuário</h1>
            <p>{userData.name} - {userData.email}</p>
          </div>
        </div>

        <div className={styles.buttons}>
          
          <button 
            onClick={() => setIsEditing(true)} 
            className={`${styles.editButton} ${isEditing ? styles.editButtonDisabled : ''}`}
            disabled={isEditing}
          >
            {isEditing ? 'Editando...' : 'Editar Dados'}
          </button>
          <button onClick={() => router.push('/admin/users')} className={styles.backButton}>
            <ArrowLeft size={20} />
            Voltar
          </button>
        </div>

        {error && (
          <div className={styles.errorMessage}>{error}</div>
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
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.name}</span>
                )}
              </div>

              <div className={styles.field}>
                <label><Mail size={20} /> Email *</label>
                <span>{userData.email}</span>
                <small>Email não pode ser alterado</small>
              </div>

              <div className={styles.field}>
                <label><Calendar size={20} /> Data de Nascimento</label>
                {isEditing ? (
                  <input
                    type="date"
                    value={editedData.birthDate || ''}
                    onChange={(e) => handleInputChange('birthDate', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.birthDate ? new Date(userData.birthDate).toLocaleDateString('pt-BR') : 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label>CPF</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.cpf ? formatCPFInput(editedData.cpf) : ''}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/\D/g, '');
                      if (cleaned.length <= 11) handleInputChange('cpf', cleaned);
                    }}
                    className={styles.input}
                    placeholder="000.000.000-00"
                    maxLength={14}
                  />
                ) : (
                  <span>{userData.cpf ? formatUtils.formatCPF(userData.cpf) : 'Não informado'}</span>
                )}
              </div>
            </div>
          </div>

          {/* Contato */}
          <div className={styles.section}>
            <h2><Phone size={25} /> Contato</h2>
            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label><Phone size={20} /> Telefone</label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={editedData.phone || ''}
                    onChange={(e) => handleInputChange('phone', formatPhoneInput(e.target.value))}
                    className={styles.input}
                    placeholder="(11) 99999-9999"
                    maxLength={15}
                  />
                ) : (
                  <span>{userData.phone ? formatUtils.formatPhone(userData.phone) : 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label><MessageCircle size={20} /> WhatsApp</label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={editedData.whatsapp || ''}
                    onChange={(e) => handleInputChange('whatsapp', formatPhoneInput(e.target.value))}
                    className={styles.input}
                    placeholder="(11) 99999-9999"
                    maxLength={15}
                  />
                ) : (
                  <span>{userData.whatsapp ? formatUtils.formatPhone(userData.whatsapp) : 'Não informado'}</span>
                )}
              </div>
            </div>
          </div>

          {/* Endereço */}
          <div className={styles.section}>
            <h2><MapPin size={25} /> Endereço</h2>
            <div className={styles.fieldsGrid}>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label>Rua/Avenida</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.street || ''}
                    onChange={(e) => handleInputChange('street', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.street || 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label>Cidade</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.city || ''}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.city || 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label>Estado</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.state || ''}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase();
                      if (value.length <= 2) handleInputChange('state', value);
                    }}
                    className={styles.input}
                    maxLength={2}
                  />
                ) : (
                  <span>{userData.state || 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label>CEP</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.zipCode ? formatCEPInput(editedData.zipCode) : ''}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/\D/g, '');
                      if (cleaned.length <= 8) handleInputChange('zipCode', cleaned);
                    }}
                    className={styles.input}
                    maxLength={9}
                  />
                ) : (
                  <span>{userData.zipCode ? formatUtils.formatZipCode(userData.zipCode) : 'Não informado'}</span>
                )}
              </div>
            </div>
          </div>

          {/* Profissional */}
          <div className={styles.section}>
            <h2><Building size={25} /> Informações Profissionais</h2>
            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label><Building size={20} /> Departamento</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.department || ''}
                    onChange={(e) => handleInputChange('department', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.department || 'Não informado'}</span>
                )}
              </div>

              <div className={styles.field}>
                <label><Briefcase size={20} /> Cargo</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedData.position || ''}
                    onChange={(e) => handleInputChange('position', e.target.value)}
                    className={styles.input}
                  />
                ) : (
                  <span>{userData.position || 'Não informado'}</span>
                )}
              </div>
            </div>
          </div>

          {/* Administração */}
          <div className={styles.section}>
            <h2><Shield size={25} /> Administração</h2>
            <div className={styles.adminActions}>
              <button onClick={handleToggleRole} className={styles.adminButton}>
                <Shield size={20} />
                Role: <strong>{userData.role}</strong>
                <span className={styles.badge}>{userData.role === 'admin' ? 'Admin' : 'User'}</span>
              </button>

              <button onClick={handleToggleStatus} className={`${styles.adminButton} ${!(userData.isActive ?? false) ? styles.inactive : ''}`}>
                <Power size={20} />
                Status: <strong>{(userData.isActive ?? false) ? 'Ativo' : 'Inativo'}</strong>
              </button>

              <button onClick={handleResetPassword} className={styles.adminButton}>
                <Key size={20} />
                Resetar senha para <strong>123456</strong>
              </button>
            </div>
          </div>

          {/* Botões */}
          {isEditing && (
            <div className={styles.actions}>
              <button onClick={handleSave} className={styles.saveButton} disabled={isSaving}>
                {isSaving ? (
                  <><div className={styles.spinner}></div> Salvando...</>
                ) : (
                  <><Save size={20} /> Salvar Alterações</>
                )}
              </button>
              <button onClick={handleCancel} className={styles.cancelButton} disabled={isSaving}>
                <X size={20} /> Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}