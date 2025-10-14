'use client';

import { useState, useEffect } from 'react';
import { projectService } from '@/lib/api';
import { X, Save, Briefcase } from 'lucide-react';
import styles from './ManageWeekProjectsModal.module.css';

interface Project {
  id: number;
  name: string;
  description?: string;
  client?: string;
  color: string;
  isActive: boolean;
}

interface ManageWeekProjectsModalProps {
  weekStart: string;
  onClose: () => void;
  onSave: () => void;
}

export default function ManageWeekProjectsModal({
  weekStart,
  onClose,
  onSave
}: ManageWeekProjectsModalProps) {
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [weekStart]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      // Carregar todos os projetos ativos e os projetos já selecionados da semana
      const [activeProjects, userWeekProjects] = await Promise.all([
        projectService.getActiveProjects(),
        projectService.getUserWeekProjects(weekStart)
      ]);

      setAllProjects(activeProjects);
      setSelectedProjectIds(userWeekProjects.map((p: Project) => p.id));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar projetos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleProject = (projectId: number) => {
    setSelectedProjectIds(prev => {
      if (prev.includes(projectId)) {
        return prev.filter(id => id !== projectId);
      } else {
        return [...prev, projectId];
      }
    });
  };

  const handleSave = async () => {
    if (selectedProjectIds.length === 0) {
      setError('Selecione pelo menos um projeto');
      return;
    }

    try {
      setSaving(true);
      setError('');

      await projectService.setUserWeekProjects(weekStart, selectedProjectIds);
      
      onSave(); // Callback para recarregar dados da página principal
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao salvar projetos');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.title}>
            <Briefcase size={24} />
            <h2>Gerenciar Projetos da Semana</h2>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.content}>
          {loading ? (
            <div className={styles.loading}>Carregando projetos...</div>
          ) : allProjects.length === 0 ? (
            <div className={styles.empty}>
              <p>Nenhum projeto ativo disponível</p>
              <small>Entre em contato com o administrador</small>
            </div>
          ) : (
            <>
              <p className={styles.description}>
                Selecione os projetos que você irá trabalhar nesta semana.
                Apenas os projetos selecionados aparecerão na sua planilha de horas.
              </p>

              <div className={styles.projectsList}>
                {allProjects.map((project) => (
                  <label
                    key={project.id}
                    className={`${styles.projectItem} ${
                      selectedProjectIds.includes(project.id) ? styles.selected : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedProjectIds.includes(project.id)}
                      onChange={() => toggleProject(project.id)}
                      disabled={saving}
                    />
                    <div className={styles.projectInfo}>
                      <div
                        className={styles.projectColor}
                        style={{ backgroundColor: project.color }}
                      />
                      <div className={styles.projectDetails}>
                        <div className={styles.projectName}>{project.name}</div>
                        {project.client && (
                          <div className={styles.projectClient}>
                            Cliente: {project.client}
                          </div>
                        )}
                        {project.description && (
                          <div className={styles.projectDescription}>
                            {project.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div className={styles.selectedCount}>
                {selectedProjectIds.length} projeto(s) selecionado(s)
              </div>
            </>
          )}
        </div>

        <div className={styles.footer}>
          <button
            className={styles.btnCancel}
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            className={styles.btnSave}
            onClick={handleSave}
            disabled={saving || loading || selectedProjectIds.length === 0}
          >
            <Save size={20} />
            {saving ? 'Salvando...' : 'Salvar Projetos'}
          </button>
        </div>
      </div>
    </div>
  );
}