"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api, Document, DocumentSpecies, ProducingUnit, PaginatedResponse } from "@/lib/api";
import { useAuthUser } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";

export default function InventoryPage() {
  const router = useRouter();
  const { canAddDocument, canEditDocument, canHomologate } = useAuthUser();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [speciesList, setSpeciesList] = useState<DocumentSpecies[]>([]);
  const [producingUnitsList, setProducingUnitsList] = useState<ProducingUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [authError, setAuthError] = useState(false);
  
  // Estados de Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpeciesFilter, setSelectedSpeciesFilter] = useState("");
  const [selectedUnitFilter, setSelectedUnitFilter] = useState("");
  const [tipoAtoFilter, setTipoAtoFilter] = useState("");
  const [accessLevelFilter, setAccessLevelFilter] = useState("");

  // Busca os dados do Django quando a página carregar
  useEffect(() => {
    async function loadData() {
      setErrorMsg("");
      const token = localStorage.getItem('access_token');
      if (!token) {
        setAuthError(true);
        setLoading(false);
        router.push('/login');
        return;
      }

      try {
        const [docRes, specRes, unitRes] = await Promise.all([
          api.get<Document[] | PaginatedResponse<Document>>('inventory/api/v1/documents/'),
          api.get<DocumentSpecies[]>('inventory/api/v1/species/'),
          api.get<ProducingUnit[]>('inventory/api/v1/producing-units/')
        ]);
        
        // Blindagem contra retornos paginados (results) ou arrays diretos do DRF
        const docsData = docRes.data;
        const docsArray = Array.isArray(docsData) 
          ? docsData 
          : (docsData as PaginatedResponse<Document>).results;
        setDocuments(docsArray || []);
        setSpeciesList(specRes.data || []);
        setProducingUnitsList(unitRes.data || []);
      } catch (error: unknown) {
        if (error && typeof error === 'object' && 'response' in error) {
          const apiError = error as { response?: { status?: number } };
          if (apiError.response?.status === 401) {
            localStorage.removeItem('access_token');
            setAuthError(true);
            router.push('/login');
            return;
          }
        }
        console.error("Erro ao carregar dados da API", error);
        setErrorMsg("Não foi possível carregar os documentos. Verifique a conexão com o servidor.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [router]);

  // Identifica o nome da espécie selecionada no filtro
  const activeSpeciesName = useMemo(() => {
    if (!selectedSpeciesFilter) return "";
    const found = speciesList.find(s => s.id.toString() === selectedSpeciesFilter);
    return found ? found.name.toLowerCase() : "";
  }, [selectedSpeciesFilter, speciesList]);

  // Filtragem dinâmica de alta performance (Geral + Espécie + Unidade + Metadado Específico da Portaria + Nível de Acesso)
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      // 1. Filtro de pesquisa geral por texto
      const query = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || (
        doc.identifier?.toLowerCase().includes(query) ||
        doc.title_or_subject?.toLowerCase().includes(query) ||
        doc.species_detail?.name?.toLowerCase().includes(query)
      );

      // 2. Filtro de Espécie Documental
      const matchesSpecies = !selectedSpeciesFilter || (
        doc.species_detail?.id.toString() === selectedSpeciesFilter
      );

      // 3. Filtro de Unidade Produtora
      const matchesUnit = !selectedUnitFilter || (
        doc.producing_unit_detail?.id?.toString() === selectedUnitFilter
      );

      // 4. Filtro específico de metadados de "Portaria" (Tipo de Ato)
      let matchesTipoAto = true;
      if (activeSpeciesName === "portaria" && tipoAtoFilter) {
        const metadadoTipoAto = doc.specific_metadata?.tipo_ato;
        matchesTipoAto = typeof metadadoTipoAto === 'string' && metadadoTipoAto.toLowerCase().includes(tipoAtoFilter.toLowerCase());
      }

      // 5. Filtro de Nível de Acesso
      const matchesAccessLevel = !accessLevelFilter || (
        doc.access_level === accessLevelFilter
      );

      return matchesSearch && matchesSpecies && matchesUnit && matchesTipoAto && matchesAccessLevel;
    });
  }, [documents, searchQuery, selectedSpeciesFilter, selectedUnitFilter, activeSpeciesName, tipoAtoFilter, accessLevelFilter]);

  // Estatísticas Rápidas (KPIs)
  const stats = useMemo(() => {
    const total = documents.length;
    const digitized = documents.filter(d => d.is_digitized).length;
    const physical = total - digitized;
    return { total, digitized, physical };
  }, [documents]);

  if (authError) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Redirecionando para login...
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* TÍTULO E BOTÃO DE CRIAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Painel do Inventário
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
            Gerencie e catalogue os documentos arquivados no acervo institucional.
          </p>
        </div>
        {canAddDocument && (
          <Button 
            className="sm:w-auto self-start bg-primary text-primary-foreground font-semibold shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-transform" 
            onClick={() => router.push('/inventory/create')}
          >
            + Novo Documento
          </Button>
        )}
      </div>

      {/* METRICAS DE ATIVIDADE (KPIs) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card className="border-border/60 shadow-sm bg-card hover:border-primary/20 transition-all duration-300">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Total do Acervo
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold text-foreground mt-1">
              {loading ? "..." : stats.total}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Documentos arquivados ativos</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm bg-card hover:border-emerald-500/20 transition-all duration-300">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Cópia Digitalizada
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {loading ? "..." : stats.digitized}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Disponíveis para consulta online</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm bg-card hover:border-amber-500/20 transition-all duration-300">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Apenas Físico
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {loading ? "..." : stats.physical}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Necessitam de busca no arquivo físico</p>
          </CardContent>
        </Card>
      </div>

      {/* PAINEL DO INVENTÁRIO (BUSCA + TABELA) */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-4 border-b border-border/50">
          <div className="flex flex-col space-y-4">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">Inventário Geral</CardTitle>
              <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Listagem oficial do acervo corporativo integrada ao banco de dados.
              </CardDescription>
            </div>
            
            {/* GRID DE FILTROS E PESQUISA */}
            <div className="flex flex-col md:flex-row gap-3">
              {/* Barra de Filtro de Texto Geral */}
              <div className="flex-1">
                <Input
                  placeholder="Filtrar por identificador ou assunto..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full border-border bg-background/50 placeholder:text-muted-foreground"
                />
              </div>

              {/* Seletor de Espécie Documental */}
              <div className="w-full md:w-48">
                <select 
                  value={selectedSpeciesFilter} 
                  onChange={(e) => {
                    setSelectedSpeciesFilter(e.target.value);
                    setTipoAtoFilter(""); // Limpa o filtro secundário ao mudar
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors duration-200 font-semibold"
                >
                  <option value="">Todas as Espécies</option>
                  {speciesList.map(s => (
                    <option key={s.id} value={s.id.toString()}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Seletor de Unidade Produtora */}
              <div className="w-full md:w-48">
                <select 
                  value={selectedUnitFilter} 
                  onChange={(e) => setSelectedUnitFilter(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors duration-200 font-semibold"
                >
                  <option value="">Todas Unidades</option>
                  {producingUnitsList.map(u => (
                    <option key={u.id} value={u.id.toString()}>{u.name}</option>
                  ))}
                </select>
              </div>

              {/* Seletor de Nível de Acesso */}
              <div className="w-full md:w-44">
                <select 
                  value={accessLevelFilter} 
                  onChange={(e) => setAccessLevelFilter(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors duration-200 font-semibold"
                >
                  <option value="">Todos Acessos</option>
                  <option value="OSTENSIVO">Ostensivo</option>
                  <option value="RESTRITO">Restrito</option>
                </select>
              </div>

              {/* Filtro Específico da Portaria (Metadado tipo_ato) */}
              {activeSpeciesName === "portaria" && (
                <div className="w-full md:w-60 animate-in slide-in-from-right-2 duration-200">
                  <Input
                    placeholder="Filtrar por Tipo de Ato (ex: Nomeação)..."
                    value={tipoAtoFilter}
                    onChange={(e) => setTipoAtoFilter(e.target.value)}
                    className="w-full border-border bg-background/50 placeholder:text-muted-foreground"
                  />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-muted-foreground text-sm font-medium">Carregando acervo institucional...</p>
            </div>
          ) : errorMsg ? (
            <div className="text-center py-12 space-y-4 max-w-md mx-auto">
              <p className="text-destructive font-semibold text-sm">{errorMsg}</p>
              <Button variant="outline" onClick={() => window.location.reload()} className="border-border">
                Tentar Novamente
              </Button>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <p className="text-center text-muted-foreground py-16 text-sm italic">
              Nenhum resultado corresponde à combinação de filtros selecionada.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/50">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent border-b border-border/50">
                    <TableHead className="font-bold text-foreground py-3.5 pl-4">Identificador</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5">Ementa / Assunto</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5">Espécie</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5">Unidade Produtora</TableHead>
                    {/* COLUNA DINÂMICA: Exibe "Tipo de Ato" se for Portaria */}
                    {activeSpeciesName === "portaria" && (
                      <TableHead className="font-bold text-foreground py-3.5 animate-in fade-in duration-200">
                        Tipo de Ato
                      </TableHead>
                    )}
                    <TableHead className="font-bold text-foreground py-3.5 text-center">Acesso</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5 text-center">Fluxo</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5 text-center">Status</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5 pr-4 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map((doc) => (
                    <TableRow 
                      key={doc.id} 
                      className="border-b border-border/40 hover:bg-muted/40 transition-colors"
                    >
                      <TableCell className="font-semibold text-foreground py-3.5 pl-4">{doc.identifier}</TableCell>
                      <TableCell className="max-w-md truncate text-muted-foreground py-3.5">{doc.title_or_subject}</TableCell>
                      <TableCell className="text-muted-foreground py-3.5">{doc.species_detail?.name || 'N/A'}</TableCell>
                      <TableCell className="text-muted-foreground py-3.5 font-medium">
                        {doc.producing_unit_detail?.name || (
                          <span className="text-muted-foreground/30 italic">Sem Unidade</span>
                        )}
                      </TableCell>
                      {/* CÉLULA DINÂMICA DE METADADO DA PORTARIA */}
                      {activeSpeciesName === "portaria" && (
                        <TableCell className="text-foreground py-3.5 font-medium animate-in fade-in duration-200">
                          {doc.specific_metadata?.tipo_ato || (
                            <span className="text-muted-foreground/40 italic">Não especificado</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="py-3.5 text-center">
                        {doc.access_level === "RESTRITO" ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-sm animate-in fade-in duration-200">
                            🔒 Restrito
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 shadow-sm animate-in fade-in duration-200">
                            🔓 Ostensivo
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 text-center">
                        {doc.workflow_status === "HOMOLOGADO" ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            Homologado
                          </span>
                        ) : doc.workflow_status === "EM_REVISAO" ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            Em Revisão
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
                            Rascunho
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 text-center">
                        {doc.is_digitized ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10">
                            Digitalizado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/10">
                            Físico
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 pr-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {canEditDocument && (doc.workflow_status !== "HOMOLOGADO" || canHomologate) && (
                            <>
                              <Button 
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/inventory/${doc.id}/edit`)}
                                className="h-7 px-2.5 text-xs font-semibold border-border text-foreground hover:bg-muted"
                              >
                                Editar
                              </Button>
                              <Button 
                                size="sm"
                                onClick={() => router.push(`/inventory/${doc.id}/process`)}
                                className="h-7 px-2.5 text-xs font-semibold bg-primary text-primary-foreground"
                              >
                                Processar
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
