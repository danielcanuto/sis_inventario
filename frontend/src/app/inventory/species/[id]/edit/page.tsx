"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { api, MetadataFieldDef, DocumentSpecies } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface EditSpeciesPageProps {
  params: Promise<{ id: string }>;
}

export default function EditSpeciesPage({ params }: EditSpeciesPageProps) {
  const router = useRouter();
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Estado do formulário principal
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // Estado para gerenciar campos de metadados dinâmicos
  const [fields, setFields] = useState<Omit<MetadataFieldDef, "id">[]>([]);

  // Estado para o novo campo sendo construído
  const [fieldName, setFieldName] = useState("");
  const [fieldLabel, setFieldLabel] = useState("");
  const [fieldType, setFieldType] = useState<"text" | "textarea" | "select" | "date" | "number">("text");
  const [fieldChoices, setFieldChoices] = useState("");

  useEffect(() => {
    async function loadSpeciesDetails() {
      setError("");
      const token = localStorage.getItem("access_token");
      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const response = await api.get<DocumentSpecies>(`inventory/api/v1/species/${id}/`);
        const species = response.data;
        setName(species.name);
        setDescription(species.description || "");
        setFields(species.fields || []);
      } catch (err: unknown) {
        console.error("Erro ao carregar detalhes da espécie", err);
        setError("Não foi possível carregar as informações desta espécie documental.");
      } finally {
        setLoading(false);
      }
    }
    loadSpeciesDetails();
  }, [id, router]);

  const handleAddField = () => {
    if (!fieldName || !fieldLabel) {
      setError("Por favor, preencha o Nome Interno e o Nome na Tela do metadado.");
      return;
    }

    // Validar Nome Interno (apenas minúsculas, números e sublinhados)
    const nameRegex = /^[a-z0-9_]+$/;
    if (!nameRegex.test(fieldName)) {
      setError("O Nome Interno deve conter apenas letras minúsculas, números e sublinhados (sem espaços ou acentos). Ex: ano_exercicio");
      return;
    }

    // Verificar se já existe campo com esse nome
    if (fields.some(f => f.name === fieldName)) {
      setError("Já existe um metadado configurado com este Nome Interno.");
      return;
    }

    const newField: Omit<MetadataFieldDef, "id"> = {
      name: fieldName,
      label: fieldLabel,
      field_type: fieldType,
      choices: fieldType === "select" ? fieldChoices : null
    };

    setFields([...fields, newField]);
    setError("");

    // Reseta form do campo
    setFieldName("");
    setFieldLabel("");
    setFieldType("text");
    setFieldChoices("");
  };

  const handleRemoveField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("O nome da espécie documental é obrigatório.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      name,
      description,
      fields
    };

    try {
      await api.put(`inventory/api/v1/species/${id}/`, payload);
      setSuccess("Espécie documental atualizada com sucesso!");
      setTimeout(() => {
        router.push("/inventory/species");
      }, 1500);
    } catch (err: unknown) {
      console.error("Erro ao atualizar espécie", err);
      setError("Erro ao atualizar espécie documental. Verifique se as permissões de acesso estão corretas.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Carregando detalhes da espécie documental...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-300">
      
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Editar Espécie Documental
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Atualize as especificações e o esquema de metadados dinâmicos da espécie documental.
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => router.push("/inventory/species")}
          className="sm:w-auto self-start border-border text-foreground hover:bg-muted"
        >
          Cancelar
        </Button>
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
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* ESPECIFICAÇÕES DA ESPÉCIE */}
          <div className="md:col-span-6 space-y-6">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-foreground">Definição da Espécie</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">Nome e descrição base da espécie documental.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="species-name-input">Nome da Espécie *</Label>
                  <Input 
                    id="species-name-input"
                    required
                    type="text" 
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Resolução, Ata, Relatório"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="species-desc-textarea">Descrição / Notas de Escopo</Label>
                  <textarea 
                    id="species-desc-textarea"
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200 placeholder:text-muted-foreground"
                    placeholder="Descreva a finalidade ou escopo desta espécie..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* DYNAMIC FIELD CONFIGURATOR */}
          <div className="md:col-span-6 space-y-6">
            <Card className="border-border shadow-sm bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-foreground">Configurar Metadados</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">Adicione ou remova campos opcionais para esta espécie documental.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* Construtor de Campo */}
                <div className="space-y-3 p-4 bg-muted/40 border border-border rounded-lg">
                  <span className="text-xs font-bold text-foreground block">Adicionar Campo ao Esquema</span>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="field-name-input">Nome Interno *</Label>
                      <Input 
                        id="field-name-input"
                        type="text" 
                        value={fieldName}
                        onChange={e => setFieldName(e.target.value)}
                        placeholder="ex: tipo_resolucao"
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="field-label-input">Nome na Tela *</Label>
                      <Input 
                        id="field-label-input"
                        type="text" 
                        value={fieldLabel}
                        onChange={e => setFieldLabel(e.target.value)}
                        placeholder="ex: Tipo de Resolução"
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="field-type-select">Tipo de Dado</Label>
                    <select 
                      id="field-type-select"
                      value={fieldType} 
                      onChange={e => setFieldType(e.target.value as 'text' | 'textarea' | 'select' | 'date' | 'number')}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                    >
                      <option value="text">Texto Curto</option>
                      <option value="textarea">Texto Longo</option>
                      <option value="date">Data</option>
                      <option value="number">Número</option>
                      <option value="select">Lista de Seleção (Combobox)</option>
                    </select>
                  </div>

                  {fieldType === "select" && (
                    <div className="space-y-1.5 animate-in slide-in-from-top-1 duration-200">
                      <Label htmlFor="field-choices-input">Opções da Lista (separadas por vírgula) *</Label>
                      <Input 
                        id="field-choices-input"
                        type="text" 
                        value={fieldChoices}
                        onChange={e => setFieldChoices(e.target.value)}
                        placeholder="Ex: Conselho, Diretoria, Plenário"
                        className="h-9"
                      />
                    </div>
                  )}

                  <Button 
                    type="button" 
                    onClick={handleAddField}
                    className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs h-9 mt-2 font-semibold"
                  >
                    + Vincular Campo
                  </Button>
                </div>

                {/* Lista de Campos Adicionados */}
                <div className="space-y-2">
                  <Label>Esquema do Metadado ({fields.length} campos)</Label>
                  <div className="min-h-[120px] p-3 bg-muted/20 border border-border rounded-md flex flex-col justify-center">
                    {fields.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center italic">
                        Nenhum campo de metadado optativo vinculado a esta espécie.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {fields.map((field, idx) => (
                          <div 
                            key={field.name} 
                            className="flex items-center justify-between p-2 bg-card border border-border rounded-md text-xs animate-in fade-in duration-200"
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-foreground">{field.label} ({field.name})</span>
                              <span className="text-[10px] text-muted-foreground">
                                Tipo: {field.field_type} {field.choices ? `[${field.choices}]` : ""}
                              </span>
                            </div>
                            <button 
                              type="button" 
                              onClick={() => handleRemoveField(idx)}
                              className="text-destructive hover:underline font-bold text-xs px-2 py-1"
                              aria-label={`Remover metadado ${field.label}`}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </CardContent>
              <CardFooter className="bg-muted/10 border-t border-border p-6">
                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full bg-primary text-primary-foreground font-semibold text-md shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-transform" 
                  disabled={submitting}
                >
                  {submitting ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardFooter>
            </Card>
          </div>

        </div>
      </form>
    </div>
  );
}
