"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, DocumentSpecies, Authority, ProducingUnit, MetadataFieldDef, Document, WorkflowStatus } from "@/lib/api";
import { useAuthUser } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function EditDocumentPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const { canChangeAccessLevel, canHomologate } = useAuthUser();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [authError, setAuthError] = useState(false);

  // Dados baseados em APIs
  const [speciesList, setSpeciesList] = useState<DocumentSpecies[]>([]);
  const [authoritiesList, setAuthoritiesList] = useState<Authority[]>([]);
  const [producingUnitsList, setProducingUnitsList] = useState<ProducingUnit[]>([]);
  
  // Estado do Formulário
  const [species, setSpecies] = useState("");
  const [producingUnit, setProducingUnit] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [titleOrSubject, setTitleOrSubject] = useState("");
  const [dateProduced, setDateProduced] = useState("");
  const [isDigitized, setIsDigitized] = useState(false);
  const [accessLevel, setAccessLevel] = useState("OSTENSIVO");
  const [workflowStatus, setWorkflowStatus] = useState<WorkflowStatus>("RASCUNHO");
  const [selectedAuthorities, setSelectedAuthorities] = useState<number[]>([]);
  
  // Metadados Dinâmicos (Schema Driven)
  const [dynamicFields, setDynamicFields] = useState<MetadataFieldDef[]>([]);
  const [dynamicData, setDynamicData] = useState<Record<string, string | number | boolean>>({});

  // Estado para cadastro rápido de novos atores
  const [showNewActorForm, setShowNewActorForm] = useState(false);
  const [newActorName, setNewActorName] = useState("");
  const [newActorDisambiguation, setNewActorDisambiguation] = useState("");

  // Estado para cadastro rápido de novas unidades produtoras
  const [showNewUnitForm, setShowNewUnitForm] = useState(false);
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitDescription, setNewUnitDescription] = useState("");

  // Carrega dependências e depois os dados atuais do documento
  useEffect(() => {
    async function loadData() {
      setError("");
      const token = localStorage.getItem('access_token');
      if (!token) {
        setAuthError(true);
        setLoading(false);
        router.push('/login');
        return;
      }

      try {
        const [speciesRes, authRes, unitRes, docRes] = await Promise.all([
          api.get<DocumentSpecies[]>('inventory/api/v1/species/'),
          api.get<Authority[]>('inventory/api/v1/authorities/'),
          api.get<ProducingUnit[]>('inventory/api/v1/producing-units/'),
          api.get<Document>(`inventory/api/v1/documents/${id}/`)
        ]);

        setSpeciesList(speciesRes.data || []);
        setAuthoritiesList(authRes.data || []);
        setProducingUnitsList(unitRes.data || []);

        // Preenche dados do documento
        const doc = docRes.data;
        setIdentifier(doc.identifier || "");
        setTitleOrSubject(doc.title_or_subject || "");
        setDateProduced(doc.date_produced || "");
        setIsDigitized(doc.is_digitized || false);
        setAccessLevel(doc.access_level || "OSTENSIVO");
        setWorkflowStatus(doc.workflow_status || "RASCUNHO");
        setSelectedAuthorities(doc.authorities || []);
        setProducingUnit(doc.producing_unit?.toString() || "");
        
        const selectedSpeciesId = doc.species_detail?.id?.toString() || "";
        setSpecies(selectedSpeciesId);

        // Preenche metadados dinâmicos
        const selectedObj = (speciesRes.data || []).find(s => s.id.toString() === selectedSpeciesId);
        if (selectedObj && selectedObj.fields) {
          setDynamicFields(selectedObj.fields);
        }
        setDynamicData(doc.specific_metadata || {});

      } catch (err: unknown) {
        console.error("Erro ao carregar dados", err);
        setError("Erro ao carregar os dados do documento. Verifique a sua conexão.");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      loadData();
    }
  }, [id, router]);

  const handleSpeciesChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setSpecies(selectedId);
    
    const selectedObj = speciesList.find(s => s.id.toString() === selectedId);
    if (selectedObj && selectedObj.fields) {
      setDynamicFields(selectedObj.fields);
      setDynamicData({});
    } else {
      setDynamicFields([]);
    }
  };

  const handleDynamicChange = (key: string, value: string) => {
    setDynamicData(prev => ({ ...prev, [key]: value }));
  };

  const addAuthority = (idStr: string) => {
    if(!idStr) return;
    const idNum = parseInt(idStr);
    if (!selectedAuthorities.includes(idNum)) {
      setSelectedAuthorities([...selectedAuthorities, idNum]);
    }
  };

  const removeAuthority = (idNum: number) => {
    setSelectedAuthorities(selectedAuthorities.filter(a => a !== idNum));
  };

  const handleCreateActor = async () => {
    if (!newActorName) return;
    try {
      const response = await api.post<Authority>('inventory/api/v1/authorities/', {
        name: newActorName,
        disambiguation_note: newActorDisambiguation
      });
      const newActor = response.data;
      
      setAuthoritiesList(prev => [...prev, newActor]);
      setSelectedAuthorities(prev => [...prev, newActor.id]);
      
      setNewActorName("");
      setNewActorDisambiguation("");
      setShowNewActorForm(false);
      
      setSuccess("Ator criado e vinculado com sucesso!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: unknown) {
      console.error("Erro ao criar autoridade", err);
      setError("Erro ao criar autoridade. Verifique os dados.");
    }
  };

  const handleCreateUnit = async () => {
    if (!newUnitName) return;
    try {
      const response = await api.post<ProducingUnit>('inventory/api/v1/producing-units/', {
        name: newUnitName,
        description: newUnitDescription
      });
      const newUnit = response.data;
      
      setProducingUnitsList(prev => [...prev, newUnit]);
      setProducingUnit(newUnit.id.toString());
      
      setNewUnitName("");
      setNewUnitDescription("");
      setShowNewUnitForm(false);
      
      setSuccess("Unidade Produtora criada e selecionada com sucesso!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: unknown) {
      console.error("Erro ao criar unidade produtora", err);
      setError("Erro ao criar unidade produtora. Verifique os dados.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      species: parseInt(species),
      producing_unit: producingUnit ? parseInt(producingUnit) : null,
      identifier,
      title_or_subject: titleOrSubject,
      date_produced: dateProduced || null,
      is_digitized: isDigitized,
      access_level: accessLevel,
      workflow_status: workflowStatus,
      authorities: selectedAuthorities,
      specific_metadata: dynamicData
    };

    try {
      await api.patch(`inventory/api/v1/documents/${id}/`, payload);
      setSuccess("Alterações salvas com sucesso!");
      // Limpa mensagem de sucesso após 3 segundos
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: unknown) {
      console.error("Erro ao salvar alterações", err);
      setError("Erro ao salvar alterações. Verifique os dados e tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authError) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Redirecionando para login...
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Carregando dados para edição...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Editar Documento
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Altere as informações regulamentares da catalogação inicial (Momento 1).
          </p>
        </div>
        
        {/* Ações Rápidas de Navegação */}
        <div className="flex flex-wrap gap-2.5 self-start">
          <Button 
            variant="outline" 
            onClick={() => router.push('/inventory')}
            className="border-border text-foreground hover:bg-muted text-xs sm:text-sm"
          >
            Voltar ao Painel
          </Button>
          <Button 
            onClick={() => router.push(`/inventory/${id}/process`)}
            className="bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:scale-[1.02] active:scale-[0.98] transition-transform"
          >
            Digitalização e Guarda (Momento 2) →
          </Button>
        </div>
      </div>

      {/* FEEDBACKS */}
      {error && (
        <div className="bg-destructive/10 text-destructive text-sm p-4 rounded-md border border-destructive/20 font-semibold animate-in slide-in-from-top-2 duration-200">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm p-4 rounded-md border border-emerald-500/20 font-semibold animate-in slide-in-from-top-2 duration-200">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* COLUNA ESQUERDA: DADOS BASE */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-foreground">Dados Principais</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">Catalogação geral do documento.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="species-select">Espécie Documental *</Label>
                    <select 
                      id="species-select"
                      required
                      value={species} 
                      onChange={handleSpeciesChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                    >
                      <option value="" disabled>Selecione...</option>
                      {speciesList.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="identifier-input">Identificador / Número *</Label>
                    <Input 
                      id="identifier-input"
                      required
                      type="text" 
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder="Ex: 010/2026"
                    />
                  </div>
                </div>

                {/* Unidade Produtora com Ação Inline */}
                <div className="space-y-1.5 border-t border-border/40 pt-4 mt-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="unit-select">Unidade Produtora</Label>
                    <button 
                      type="button" 
                      onClick={() => setShowNewUnitForm(!showNewUnitForm)}
                      className="text-xs text-primary hover:underline font-semibold"
                    >
                      {showNewUnitForm ? "Cancelar" : "+ Nova Unidade"}
                    </button>
                  </div>
                  
                  {!showNewUnitForm ? (
                    <select 
                      id="unit-select"
                      value={producingUnit} 
                      onChange={e => setProducingUnit(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                    >
                      <option value="">Selecione...</option>
                      {producingUnitsList.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-3 p-3 bg-muted/40 border border-border rounded-md animate-in slide-in-from-top-1 duration-200">
                      <div className="space-y-1.5">
                        <Label htmlFor="new-unit-name">Nome da Unidade *</Label>
                        <Input 
                          id="new-unit-name"
                          type="text" 
                          value={newUnitName}
                          onChange={e => setNewUnitName(e.target.value)}
                          className="h-8 py-1"
                          placeholder="Ex: Departamento de Recursos Humanos"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="new-unit-desc">Descrição (Opcional)</Label>
                        <Input 
                          id="new-unit-desc"
                          type="text" 
                          value={newUnitDescription}
                          onChange={e => setNewUnitDescription(e.target.value)}
                          className="h-8 py-1"
                          placeholder="Descrição breve da unidade..."
                        />
                      </div>
                      <div className="flex justify-end pt-1">
                        <Button 
                          type="button"
                          size="sm" 
                          className="bg-primary text-primary-foreground text-xs h-8"
                          onClick={handleCreateUnit}
                          disabled={!newUnitName}
                        >
                          Salvar Unidade
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="title-subject-textarea">Ementa / Assunto *</Label>
                  <textarea 
                    id="title-subject-textarea"
                    required
                    rows={4}
                    value={titleOrSubject}
                    onChange={e => setTitleOrSubject(e.target.value)}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200 placeholder:text-muted-foreground"
                    placeholder="Descreva o conteúdo do documento..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="date-produced-input">Data de Produção</Label>
                    <Input 
                      id="date-produced-input"
                      type="date" 
                      value={dateProduced}
                      onChange={e => setDateProduced(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="access-level-select">Nível de Acesso *</Label>
                    <select 
                      id="access-level-select"
                      required
                      disabled={!canChangeAccessLevel}
                      value={accessLevel} 
                      onChange={e => setAccessLevel(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                    >
                      <option value="OSTENSIVO">Ostensivo</option>
                      <option value="RESTRITO">Restrito</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="workflow-status-select">Status no Fluxo *</Label>
                    <select
                      id="workflow-status-select"
                      required
                      value={workflowStatus}
                      onChange={e => setWorkflowStatus(e.target.value as WorkflowStatus)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                    >
                      <option value="RASCUNHO">Rascunho</option>
                      <option value="EM_REVISAO">Em Revisão</option>
                      {(canHomologate || workflowStatus === "HOMOLOGADO") && (
                        <option value="HOMOLOGADO">Homologado</option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="h-10 flex items-center bg-muted/40 px-3 rounded-md border border-border mt-4">
                  <label className="flex items-center space-x-3 cursor-pointer w-full select-none">
                    <input 
                      type="checkbox" 
                      checked={isDigitized}
                      onChange={e => setIsDigitized(e.target.checked)}
                      className="h-4 w-4 rounded border-border bg-background text-primary focus:ring-ring transition-colors duration-200"
                    />
                    <span className="text-sm font-semibold text-foreground">Possui cópia digitalizada?</span>
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* METADADOS DINÂMICOS */}
            {dynamicFields.length > 0 && (
              <Card className="border-primary/20 shadow-sm bg-primary/5">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-bold text-primary">
                    Metadados Específicos: {speciesList.find(s=>s.id.toString()===species)?.name}
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">Metadados definidos pelo esquema corporativo.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dynamicFields.map(field => (
                      <div key={field.name} className={`space-y-1.5 ${field.field_type === 'textarea' ? 'md:col-span-2' : ''}`}>
                        <Label htmlFor={`dynamic-${field.name}`}>{field.label}</Label>
                        {field.field_type === 'textarea' ? (
                          <textarea 
                            id={`dynamic-${field.name}`}
                            value={dynamicData[field.name]?.toString() || ''}
                            onChange={(e) => handleDynamicChange(field.name, e.target.value)}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                            rows={2}
                          />
                        ) : field.field_type === 'select' ? (
                          <select 
                            id={`dynamic-${field.name}`}
                            value={dynamicData[field.name]?.toString() || ''}
                            onChange={(e) => handleDynamicChange(field.name, e.target.value)}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200"
                          >
                            <option value="">Selecione...</option>
                            {field.choices?.split(',').map((choice: string) => (
                              <option key={choice.trim()} value={choice.trim()}>
                                {choice.trim()}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input 
                            id={`dynamic-${field.name}`}
                            type={field.field_type === 'date' ? 'date' : field.field_type === 'number' ? 'number' : 'text'}
                            value={dynamicData[field.name]?.toString() || ''}
                            onChange={(e) => handleDynamicChange(field.name, e.target.value)}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* COLUNA DIREITA: AUTORIDADES E AÇÕES */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="border-border shadow-sm bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-foreground">Atores Envolvidos</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">Associe autoridades e servidores responsáveis pelo documento.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* Combobox de Autoridades */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="authority-combobox-trigger">Vincular Autoridade</Label>
                    <button 
                      type="button" 
                      onClick={() => setShowNewActorForm(!showNewActorForm)}
                      className="text-xs text-primary hover:underline font-semibold"
                    >
                      {showNewActorForm ? "Cancelar" : "+ Novo Ator"}
                    </button>
                  </div>
                  
                  {!showNewActorForm ? (
                    <Combobox
                      options={authoritiesList.filter(a => !selectedAuthorities.includes(a.id))}
                      onSelect={(idNum) => addAuthority(idNum)}
                      placeholder="Buscar por nome..."
                    />
                  ) : (
                    <div className="space-y-3 p-3 bg-muted/40 border border-border rounded-md animate-in slide-in-from-top-1 duration-200">
                      <div className="space-y-1.5">
                        <Label htmlFor="new-actor-name">Nome *</Label>
                        <Input 
                          id="new-actor-name"
                          type="text" 
                          value={newActorName}
                          onChange={e => setNewActorName(e.target.value)}
                          className="h-8 py-1"
                          placeholder="Nome da autoridade..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="new-actor-disambiguation">Nota de Desambiguação</Label>
                        <Input 
                          id="new-actor-disambiguation"
                          type="text" 
                          value={newActorDisambiguation}
                          onChange={e => setNewActorDisambiguation(e.target.value)}
                          className="h-8 py-1"
                          placeholder="Ex: CPF, Matrícula ou Cargo"
                        />
                      </div>
                      <div className="flex justify-end pt-1">
                        <Button 
                          type="button"
                          size="sm" 
                          className="bg-primary text-primary-foreground text-xs h-8"
                          onClick={handleCreateActor}
                          disabled={!newActorName}
                        >
                          Salvar Ator
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Painel de Tags Selecionadas */}
                <div className="min-h-[120px] p-4 bg-muted/20 border border-border rounded-md flex flex-col justify-center">
                  {selectedAuthorities.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center italic">
                      Nenhuma autoridade vinculada ao documento.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 align-start">
                      {selectedAuthorities.map(idNum => {
                        const auth = authoritiesList.find(a => a.id === idNum);
                        if(!auth) return null;
                        return (
                          <span 
                            key={idNum} 
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/10 shadow-sm animate-in fade-in duration-200"
                          >
                            {auth.name}
                            <button 
                              type="button" 
                              onClick={() => removeAuthority(idNum)}
                              className="w-4 h-4 rounded-full bg-primary/20 hover:bg-primary/30 flex items-center justify-center text-primary transition-colors"
                              aria-label={`Remover autoridade ${auth.name}`}
                            >
                              <span className="text-[10px] font-bold leading-none select-none">✕</span>
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

              </CardContent>
              <CardFooter className="bg-muted/10 border-t border-border p-6 flex flex-col sm:flex-row gap-3">
                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full bg-primary text-primary-foreground font-semibold text-md shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-transform" 
                  disabled={submitting}
                >
                  {submitting ? "Processando..." : "Salvar Alterações"}
                </Button>
              </CardFooter>
            </Card>
          </div>

        </div>
      </form>
    </div>
  );
}
