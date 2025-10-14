'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { projectService } from '@/lib/api';
import { ArrowLeft, Save, Users } from 'lucide-react';
import styles from '../new/new.module.css';

interface Project {
  id: number;
  name: string;
  description?: string;
  client?: string;
  code?: string;
  startDate?: string;
  endDate?: string;
  color: string;
  isActive: boolean;
}

interface UserInProject {
  userId: number;
  userName: string;
  userEmail: string;
  lastWeek: string;
}

export default function EditProjectPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [project, setProject] = useState<Project | null>(null);
  const [usersInProject, setUsersInProject] = useState<UserInProject[]>([]);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    client: '',
    code: '',
    startDate: '',
    endDate: '',
    color: '#3B82F6',
    isActive: true,
  });

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const [projectData, usersData] = await Promise.all([
        projectService.getProject(projectId),
        projectService.getUsersInProject(projectId)
      ]);

      setProject(projectData);
      setUsersInProject(usersData);

      setFormData({
        name: projectData.name,
        description: projectData.description || '',
        client: projectData.client || '',
        code: projectData.code || '',
        startDate: projectData.startDate || '',
        endDate: projectData.endDate || '',
        color: projectData.color,
        isActive: projectData.isActive,
      });

      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar projeto');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, isActive: e.target.checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('O nome do projeto é obrigatório');
      return;
    }

    try {
      setSaving(true);
      setError('');

      await projectService.updateProject(projectId, {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        client: formData.client.trim() || undefined,
        code: formData.code.trim() || undefined,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        color: formData.color,
        isActive: formData.isActive,
      });

      router.push('/admin/projects');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao atualizar projeto');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <DashboardLayout userRole="admin">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          Carregando projeto...
        </div>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout userRole="admin">
        <div style={{ textAlign: 'center', padding: '40px', color: '#dc2626' }}>
          Projeto não encontrado
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <button
            className={styles.btnBack}
            onClick={() => router.push('/admin/projects')}
          >
            <ArrowLeft size={20} />
            Voltar
          </button>
          <div>
            <h1>Editar Projeto</h1>
            <p>Atualize as informações do projeto</p>
          </div>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGrid}>
            {/* Nome do Projeto */}
            <div className={styles.formGroup}>
              <label htmlFor="name">Nome do Projeto *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ex: Sistema de Gestão"
                required
                disabled={saving}
              />
            </div>

            {/* Código do Projeto */}
            <div className={styles.formGroup}>
              <label htmlFor="code">Código do Projeto</label>
              <input
                type="text"
                id="code"
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="Ex: PROJ-001"
                disabled={saving}
              />
            </div>

            {/* Cliente */}
            <div className={styles.formGroup}>
              <label htmlFor="client">Cliente</label>
              <input
                type="text"
                id="client"
                name="client"
                value={formData.client}
                onChange={handleChange}
                placeholder="Ex: Empresa XYZ"
                disabled={saving}
              />
            </div>

            {/* Cor do Projeto */}
            <div className={styles.formGroup}>
              <label htmlFor="color">Cor do Projeto</label>
              <div className={styles.colorPicker}>
                <input
                  type="color"
                  id="color"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  disabled={saving}
                />
                <span className={styles.colorValue}>{formData.color}</span>
              </div>
            </div>

            {/* Data de Início */}
            <div className={styles.formGroup}>
              <label htmlFor="startDate">Data de Início</label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                disabled={saving}
              />
            </div>

            {/* Data de Fim */}
            <div className={styles.formGroup}>
              <label htmlFor="endDate">Data de Término</label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                disabled={saving}
              />
            </div>
          </div>

          {/* Descrição */}
          <div className={styles.formGroup}>
            <label htmlFor="description">Descrição</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Descreva o projeto..."
              rows={4}
              disabled={saving}
            />
          </div>

          {/* Status Ativo */}
          <div className={styles.formGroup}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={handleCheckboxChange}
                disabled={saving}
              />
              Projeto Ativo
            </label>
          </div>

          {/* Usuários trabalhando no projeto */}
          {usersInProject.length > 0 && (
            <div style={{ 
              marginTop: '24px', 
              padding: '16px', 
              background: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <h3 style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                marginBottom: '12px',
                fontSize: '16px'
              }}>
                <Users size={20} />
                Usuários trabalhando neste projeto
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {usersInProject.map(user => (
                  <li key={user.userId} style={{ 
                    padding: '8px 0',
                    borderBottom: '1px solid #e5e7eb',
                    fontSize: '14px'
                  }}>
                    <strong>{user.userName}</strong> ({user.userEmail})
                    <span style={{ color: '#6b7280', marginLeft: '8px' }}>
                      - Última semana: {formatDate(user.lastWeek)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Botões */}
          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={() => router.push('/admin/projects')}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.btnSave}
              disabled={saving}
            >
              <Save size={20} />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}