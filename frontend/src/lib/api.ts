import axios from 'axios';

const getBaseURL = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    // Detecta dinamicamente o IP/Host da requisição no navegador e mapeia para a porta 8000 do Django
    const hostname = window.location.hostname;
    return `http://${hostname}:8000/`;
  }
  return 'http://localhost:8000/';
};

// Criação da instância do Axios apontando para o nosso backend Django
export const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para injetar o Token em todas as requisições (se ele existir no navegador)
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Interceptor de resposta para tratar expiração de tokens e erros 401 de forma resiliente
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        // Token inválido/expirado, limpamos do localStorage
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        
        // Se a requisição original for um GET (leitura pública), tentamos novamente uma vez sem o header
        const originalRequest = error.config;
        if (originalRequest && originalRequest.method === 'get' && !originalRequest._retry) {
          originalRequest._retry = true;
          if (originalRequest.headers) {
            delete originalRequest.headers.Authorization;
          }
          return api(originalRequest);
        }
      }
    }
    return Promise.reject(error);
  }
);

// Tipagens para o Typescript
export interface MetadataFieldDef {
  name: string;
  label: string;
  field_type: 'text' | 'textarea' | 'select' | 'date' | 'number';
  choices?: string | null;
}

export interface PaginatedResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
}

export interface DocumentSpecies {
  id: number;
  name: string;
  description?: string | null;
  fields?: MetadataFieldDef[];
}

export interface Authority {
  id: number;
  name: string;
  disambiguation_note?: string;
}

export interface ProducingUnit {
  id: number;
  name: string;
  description?: string;
}

export type WorkflowStatus = 'RASCUNHO' | 'EM_REVISAO' | 'HOMOLOGADO';

export interface CurrentUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  cpf: string | null;
  is_staff: boolean;
  is_superuser: boolean;
  is_archive_staff: boolean;
  roles: string[];
  permissions: string[];
}

export interface Document {
  id: number;
  identifier: string;
  title_or_subject: string;
  date_produced: string | null;
  species?: number;
  species_detail: DocumentSpecies;
  is_digitized: boolean;
  access_level?: string;
  workflow_status?: WorkflowStatus;
  specific_metadata?: Record<string, string | number | boolean>;
  producing_unit?: number | null;
  producing_unit_detail?: ProducingUnit | null;
  authorities?: number[];
}

