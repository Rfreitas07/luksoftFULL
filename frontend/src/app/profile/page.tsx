'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  User, 
  Save,
  X,
  Camera,
  Upload,
  Edit,
  ArrowLeft,
  Calendar,
  Phone,
  MapPin,
  Building,
  Briefcase,
  Mail,
  MessageCircle
} from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { userService, UpdateProfileData, formatUtils } from '@/lib/api';
import styles from './profile.module.css';

export default function ProfilePage() {
  const [editedUser, setEditedUser] = useState<UpdateProfileData>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Usar AuthContext em vez de localStorage direto
  const { user, isLoading, isAuthenticated, updateUserProfile, updateAvatar, refreshUserData } = useAuth();
  
  const router = useRouter();

  useEffect(() => {
    // Verificar autenticação
    if (!isLoading && !isAuthenticated) {
      router.push('/');
      return;
    }

    // Se usuário carregado, inicializar dados editáveis
    if (user) {
      setEditedUser({
        name: user.name,
        email: user.email,
        birthDate: user.birthDate ? user.birthDate.split('T')[0] : '',
        cpf: user.cpf || '',
        phone: user.phone || '',
        whatsapp: user.whatsapp || '',
        street: user.street || '',
        city: user.city || '',
        state: user.state || '',
        zipCode: user.zipCode || '',
        department: user.department || '',
        position: user.position || '',
      });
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

  const handleKeyDown = (e: React.KeyboardEvent, nextFieldId?: string) => {
    if (e.key === 'Enter' && nextFieldId) {
      e.preventDefault();
      const nextField = document.getElementById(nextFieldId) as HTMLInputElement;
      nextField?.focus();
    }
  };

  const handleInputChange = (field: keyof UpdateProfileData, value: string) => {
    setEditedUser((prev: UpdateProfileData) => ({
      ...prev,
      [field]: value
    }));
  };

  const validateAndCleanData = (data: UpdateProfileData) => {
    const cleanData: any = {};
    
    Object.keys(data).forEach(key => {
      const value = data[key as keyof UpdateProfileData];
      if (value && value.trim() !== '') {
        cleanData[key] = value.trim();
      }
    });
    
    return cleanData;
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      setIsSaving(true);
      setError('');

      const cleanedData = validateAndCleanData(editedUser);
      
      // Atualizar no backend
      const updatedProfile = await userService.updateFullProfile(user.id, cleanedData);
      
      // Atualizar no AuthContext (sincroniza automaticamente)
      updateUserProfile(updatedProfile);
      
      // Atualizar dados locais
      setEditedUser({
        name: updatedProfile.name,
        email: updatedProfile.email,
        birthDate: updatedProfile.birthDate ? updatedProfile.birthDate.split('T')[0] : '',
        cpf: updatedProfile.cpf || '',
        phone: updatedProfile.phone || '',
        whatsapp: updatedProfile.whatsapp || '',
        street: updatedProfile.street || '',
        city: updatedProfile.city || '',
        state: updatedProfile.state || '',
        zipCode: updatedProfile.zipCode || '',
        department: updatedProfile.department || '',
        position: updatedProfile.position || '',
      });
      
      setIsEditing(false);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setEditedUser({
        name: user.name,
        email: user.email,
        birthDate: user.birthDate ? user.birthDate.split('T')[0] : '',
        cpf: user.cpf || '',
        phone: user.phone || '',
        whatsapp: user.whatsapp || '',
        street: user.street || '',
        city: user.city || '',
        state: user.state || '',
        zipCode: user.zipCode || '',
        department: user.department || '',
        position: user.position || '',
      });
    }
    setIsEditing(false);
    setError('');
  };

  const handleAvatarUpload = async (file: File) => {
    if (!user) return;

    const validationError = validateFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setIsUploadingAvatar(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('avatar', file);
      formData.append('email', user.email);

      const response = await userService.uploadAvatar(formData);
      
      // Atualizar avatar no AuthContext (sincroniza automaticamente)
      updateAvatar(response.avatarPath);
      
    } catch (error: any) {
      setUploadError(error.message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const validateFile = (file: File): string | null => {
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      return 'Formato não aceito. Use: JPG, JPEG ou PNG';
    }
    if (file.size > 2 * 1024 * 1024) {
      return 'Arquivo muito grande. Máximo: 2MB';
    }
    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleAvatarUpload(file);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const getAvatarUrl = () => {
    if (!user?.avatar) return null;
    if (user.avatar.startsWith('http')) return user.avatar;
    return `http://localhost:3000${user.avatar}`;
  };

  const formatCPF = (cpf: string) => formatUtils.formatCPF(cpf);
  const formatPhone = (phone: string) => formatUtils.formatPhone(phone);
  const formatZipCode = (zipCode: string) => formatUtils.formatZipCode(zipCode);

  // Loading state
  if (isLoading || !user) {
    return (
      <DashboardLayout userRole={user?.role === 'admin' ? 'admin' : 'user'}>
        <div className={styles.loading}>Carregando perfil...</div>
      </DashboardLayout>
    );
  }

  // Se não autenticado
  if (!isAuthenticated) {
    return null;
  }

  return (
    <DashboardLayout userRole={user.role === 'admin' ? 'admin' : 'user'}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          
          
          <div className={styles.headerContent}>
            <h1>Meu Perfil</h1>
            <p>Gerencie suas informações pessoais:</p>
          </div>

          
        </div>
<div className={styles.buttons}><button 
            onClick={() => setIsEditing(true)} 
            className={`${styles.editButton} ${isEditing ? styles.editButtonDisabled : ''}`}
            disabled={isEditing}
          >
            <Edit size={16} />
            {isEditing ? 'Editando...' : 'Editar Perfil'}
          </button>
          <button onClick={() => router.back()} className={styles.backButton}>
            <ArrowLeft size={20} />
            Voltar
          </button>
          </div>
        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}

        <div className={styles.profileCard}>
          {/* Seção de Avatar */}
          <div className={styles.avatarSection}>
            
            
            
            <div className={styles.alterFoto}>
            <div className={styles.avatar}>
              {getAvatarUrl() ? (
                <img 
                  src={getAvatarUrl()!} 
                  alt="Avatar" 
                  className={styles.avatarImage}
                />
              ) : (
                <User size={60} />
              )}
              
              {isUploadingAvatar && (
                <div className={styles.avatarLoading}>
                  <div className={styles.spinner}></div>
                </div>
              )}
            </div>
            
            <button 
              onClick={openFileDialog} 
              className={styles.changeAvatarButton}
              disabled={isUploadingAvatar}
            >
              {isUploadingAvatar ? (
                <>
                  <Upload size={16} />
                  Enviando...
                </>
              ) : (
                <>
                  <Camera size={16} />
                  {user.avatar ? 'Alterar Foto' : 'Adicionar Foto'}
                </>
              )}
            </button>
</div>


            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />

            {uploadError && (
              <div className={styles.uploadError}>
                {uploadError}
              </div>
            )}
            {/* Dicas de upload */}
            <div className={styles.uploadTips}>
              <small>
                <strong>Dicas para melhor resultado:</strong><br/>
                • Formatos: JPG, JPEG, PNG<br/>
                • Tamanho máximo: 2MB<br/>
                • Recomendado: imagem quadrada 400x400px<br/>
                • A imagem será redimensionada automaticamente
              </small>
            </div>
          </div>

          {/* Informações Pessoais */}
          <div className={styles.profileContent}>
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
                      id="name-field"
                      type="text"
                      value={editedUser.name || ''}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, 'birthdate-field')}
                      className={styles.input}
                      required
                    />
                  ) : (
                    <span>{user.name}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>
                    <Mail size={20} />
                    Email *
                  </label>
                  <span>{user.email}</span>
                  <small>O email não pode ser alterado</small>
                </div>

                <div className={styles.field}>
                  <label>
                    <Calendar size={20} />
                    Data de Nascimento
                  </label>
                  {isEditing ? (
                    <input
                      id="birthdate-field"
                      type="date"
                      value={editedUser.birthDate || ''}
                      onChange={(e) => handleInputChange('birthDate', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, 'cpf-field')}
                      className={styles.input}
                    />
                  ) : (
                    <span>
                      {user.birthDate 
                        ? new Date(user.birthDate).toLocaleDateString('pt-BR')
                        : 'Não informado'
                      }
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>CPF</label>
                  {isEditing ? (
                    <input
                      id="cpf-field"
                      type="text"
                      value={editedUser.cpf ? formatCPFInput(editedUser.cpf) : ''}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '');
                        if (cleaned.length <= 11) {
                          handleInputChange('cpf', cleaned);
                        }
                      }}
                      onKeyDown={(e) => handleKeyDown(e, 'phone-field')}
                      className={styles.input}
                      placeholder="000.000.000-00"
                      maxLength={14}
                    />
                  ) : (
                    <span>{user.cpf ? formatCPF(user.cpf) : 'Não informado'}</span>
                  )}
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
                    Telefone
                  </label>
                  {isEditing ? (
                    <input
                      id="phone-field"
                      type="tel"
                      value={editedUser.phone || ''}
                      onChange={(e) => {
                        const formatted = formatPhoneInput(e.target.value);
                        handleInputChange('phone', formatted);
                      }}
                      onKeyDown={(e) => handleKeyDown(e, 'whatsapp-field')}
                      className={styles.input}
                      placeholder="(11) 99999-9999"
                      maxLength={15}
                    />
                  ) : (
                    <span>{user.phone ? formatPhone(user.phone) : 'Não informado'}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>
                    <MessageCircle size={20} />
                    WhatsApp
                  </label>
                  {isEditing ? (
                    <input
                      id="whatsapp-field"
                      type="tel"
                      value={editedUser.whatsapp || ''}
                      onChange={(e) => {
                        const formatted = formatPhoneInput(e.target.value);
                        handleInputChange('whatsapp', formatted);
                      }}
                      onKeyDown={(e) => handleKeyDown(e, 'street-field')}
                      className={styles.input}
                      placeholder="(11) 99999-9999"
                      maxLength={15}
                    />
                  ) : (
                    <span>{user.whatsapp ? formatPhone(user.whatsapp) : 'Não informado'}</span>
                  )}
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
                  {isEditing ? (
                    <input
                      id="street-field"
                      type="text"
                      value={editedUser.street || ''}
                      onChange={(e) => handleInputChange('street', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, 'city-field')}
                      className={styles.input}
                      placeholder="Ex: Rua das Flores, 123"
                    />
                  ) : (
                    <span>{user.street || 'Não informado'}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>Cidade</label>
                  {isEditing ? (
                    <input
                      id="city-field"
                      type="text"
                      value={editedUser.city || ''}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, 'state-field')}
                      className={styles.input}
                      placeholder="Ex: São Paulo"
                    />
                  ) : (
                    <span>{user.city || 'Não informado'}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>Estado</label>
                  {isEditing ? (
                    <input
                      id="state-field"
                      type="text"
                      value={editedUser.state || ''}
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase();
                        if (value.length <= 2) {
                          handleInputChange('state', value);
                        }
                      }}
                      onKeyDown={(e) => handleKeyDown(e, 'cep-field')}
                      className={styles.input}
                      placeholder="SP"
                      maxLength={2}
                    />
                  ) : (
                    <span>{user.state || 'Não informado'}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>CEP</label>
                  {isEditing ? (
                    <input
                      id="cep-field"
                      type="text"
                      value={editedUser.zipCode ? formatCEPInput(editedUser.zipCode) : ''}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '');
                        if (cleaned.length <= 8) {
                          handleInputChange('zipCode', cleaned);
                        }
                      }}
                      onKeyDown={(e) => handleKeyDown(e, 'department-field')}
                      className={styles.input}
                      placeholder="00000-000"
                      maxLength={9}
                    />
                  ) : (
                    <span>{user.zipCode ? formatZipCode(user.zipCode) : 'Não informado'}</span>
                  )}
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
                  {isEditing ? (
                    <input
                      id="department-field"
                      type="text"
                      value={editedUser.department || ''}
                      onChange={(e) => handleInputChange('department', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, 'position-field')}
                      className={styles.input}
                      placeholder="Ex: Desenvolvimento"
                    />
                  ) : (
                    <span>{user.department || 'Não informado'}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label>
                    <Briefcase size={20} />
                    Cargo
                  </label>
                  {isEditing ? (
                    <input
                      id="position-field"
                      type="text"
                      value={editedUser.position || ''}
                      onChange={(e) => handleInputChange('position', e.target.value)}
                      className={styles.input}
                      placeholder="Ex: Desenvolvedor Frontend"
                    />
                  ) : (
                    <span>{user.position || 'Não informado'}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Botões de Ação */}
            {isEditing && (
              <div className={styles.actions}>
                <button 
                  onClick={handleSave} 
                  className={styles.saveButton}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <div className={styles.spinner}></div>
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save size={25} />
                      Salvar Alterações
                    </>
                  )}
                </button>
                
                <button 
                  onClick={handleCancel} 
                  className={styles.cancelButton}
                  disabled={isSaving}
                >
                  <X size={25} />
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}