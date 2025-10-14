'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { projectService } from '@/lib/api';
import { ArrowLeft, Save } from 'lucide-react';
import styles from './new.module.css';

export default function NewProjectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    client: '',
    code: '',
    startDate: '',
    endDate: '',
    color: '#3B82F6',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('O nome do projeto é obrigatório');
      return;
    }

    try {
      setLoading(true);
      setError('');

      await projectService.createProject({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        client: formData.client.trim() || undefined,
        code: formData.code.trim() || undefined,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        color: formData.color,
      });

      router.push('/admin/projects');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao criar projeto');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
            <h1>Novo Projeto</h1>
            <p>Preencha as informações do projeto</p>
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
                disabled={loading}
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
                disabled={loading}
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
                disabled={loading}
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
                  disabled={loading}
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
                disabled={loading}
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
                disabled={loading}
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
              disabled={loading}
            />
          </div>

          {/* Botões */}
          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={() => router.push('/admin/projects')}
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.btnSave}
              disabled={loading}
            >
              <Save size={20} />
              {loading ? 'Salvando...' : 'Criar Projeto'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}