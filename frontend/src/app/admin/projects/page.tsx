'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { projectService } from '@/lib/api';
import { Plus, Edit, Trash2, Power, Users, Calendar } from 'lucide-react';
import styles from './projects.module.css';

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
  createdAt: string;
  updatedAt: string;
}

export default function AdminProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const data = await projectService.getProjects();
      setProjects(data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar projetos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: number) => {
    if (!confirm('Deseja alterar o status deste projeto?')) return;

    try {
      await projectService.toggleActive(id);
      await loadProjects();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao alterar status');
    }
  };

  const handleDelete = async (id: number, projectName: string) => {
    if (!confirm(`Tem certeza que deseja excluir o projeto "${projectName}"?\n\nEsta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      await projectService.deleteProject(id);
      await loadProjects();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao excluir projeto');
    }
  };

  const filteredProjects = projects.filter(project => {
    if (filterActive === 'active') return project.isActive;
    if (filterActive === 'inactive') return !project.isActive;
    return true;
  });

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <DashboardLayout userRole="admin">
        <div className={styles.loading}>Carregando projetos...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Gerenciamento de Projetos</h1>
            <p>Cadastre e gerencie os projetos da empresa</p>
          </div>
          <button
            className={styles.btnNew}
            onClick={() => router.push('/admin/projects/new')}
          >
            <Plus size={20} />
            Novo Projeto
          </button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {/* Filtros */}
        <div className={styles.filters}>
          <button
            className={`${styles.filterBtn} ${filterActive === 'all' ? styles.active : ''}`}
            onClick={() => setFilterActive('all')}
          >
            Todos ({projects.length})
          </button>
          <button
            className={`${styles.filterBtn} ${filterActive === 'active' ? styles.active : ''}`}
            onClick={() => setFilterActive('active')}
          >
            Ativos ({projects.filter(p => p.isActive).length})
          </button>
          <button
            className={`${styles.filterBtn} ${filterActive === 'inactive' ? styles.active : ''}`}
            onClick={() => setFilterActive('inactive')}
          >
            Inativos ({projects.filter(p => !p.isActive).length})
          </button>
        </div>

        {/* Lista de projetos */}
        <div className={styles.projectsList}>
          {filteredProjects.length === 0 ? (
            <div className={styles.empty}>
              <p>Nenhum projeto encontrado</p>
              <button
                className={styles.btnNewEmpty}
                onClick={() => router.push('/admin/projects/new')}
              >
                <Plus size={20} />
                Criar Primeiro Projeto
              </button>
            </div>
          ) : (
            filteredProjects.map(project => (
              <div key={project.id} className={styles.projectCard}>
                <div className={styles.projectHeader}>
                  <div className={styles.projectColor} style={{ backgroundColor: project.color }} />
                  <div className={styles.projectTitle}>
                    <h3>{project.name}</h3>
                    {project.code && <span className={styles.projectCode}>{project.code}</span>}
                  </div>
                  <div className={styles.projectStatus}>
                    <span className={project.isActive ? styles.statusActive : styles.statusInactive}>
                      {project.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                </div>

                {project.description && (
                  <p className={styles.projectDescription}>{project.description}</p>
                )}

                <div className={styles.projectMeta}>
                  {project.client && (
                    <div className={styles.metaItem}>
                      <Users size={16} />
                      <span>Cliente: {project.client}</span>
                    </div>
                  )}
                  {(project.startDate || project.endDate) && (
                    <div className={styles.metaItem}>
                      <Calendar size={16} />
                      <span>
                        {formatDate(project.startDate)} - {formatDate(project.endDate)}
                      </span>
                    </div>
                  )}

 <div className={styles.projectActions}>
                  <button
                    className={styles.btnEdit}
                    onClick={() => router.push(`/admin/projects/${project.id}`)}
                    title="Editar projeto"
                  >
                    <Edit size={18} />
                   
                  </button>
                  
                  <button
                    className={styles.btnToggle}
                    onClick={() => handleToggleActive(project.id)}
                    title={project.isActive ? 'Desativar projeto' : 'Ativar projeto'}
                  >
                    <Power size={18} />
                   
                  </button>

                  <button
                    className={styles.btnDelete}
                    onClick={() => handleDelete(project.id, project.name)}
                    title="Excluir projeto"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                </div>

               
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}