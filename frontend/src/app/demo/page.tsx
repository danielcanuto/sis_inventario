"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Document, DocumentSpecies } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";

export default function PortalDemonstracao() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [speciesList, setSpeciesList] = useState<DocumentSpecies[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estados de Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpeciesFilter, setSelectedSpeciesFilter] = useState("");
  const [tipoAtoFilter, setTipoAtoFilter] = useState("");

  // Simula um carregamento de rede realista e injeta os dados mockados
  useEffect(() => {
    const timer = setTimeout(() => {
      setDocuments([
        {
          id: 1,
          identifier: "DEC-001/2026",
          title_or_subject: "Regulamento interno de guarda de documentos históricos e digitais.",
          date_produced: "2026-01-15",
          species_detail: { id: 10, name: "Decreto" },
          is_digitized: true,
          access_level: "OSTENSIVO",
          specific_metadata: {}
        },
        {
          id: 2,
          identifier: "OF-240/2026",
          title_or_subject: "Relatório anual de conformidade arquivística e ISAAR-CPF.",
          date_produced: "2026-03-10",
          species_detail: { id: 11, name: "Ofício" },
          is_digitized: true,
          access_level: "OSTENSIVO",
          specific_metadata: {}
        },
        {
          id: 3,
          identifier: "PORT-012/2026",
          title_or_subject: "Nomeação da comissão setorial de avaliação de documentos públicos.",
          date_produced: "2026-04-02",
          species_detail: { id: 12, name: "Portaria" },
          is_digitized: false,
          access_level: "OSTENSIVO",
          specific_metadata: { tipo_ato: "Nomeação" }
        },
        {
          id: 4,
          identifier: "DEC-002/2026",
          title_or_subject: "Diretrizes de transparência e consulta livre ao cidadão.",
          date_produced: "2026-05-18",
          species_detail: { id: 10, name: "Decreto" },
          is_digitized: true,
          access_level: "OSTENSIVO",
          specific_metadata: {}
        },
        {
          id: 5,
          identifier: "PORT-013/2026",
          title_or_subject: "Exoneração a pedido de assessor técnico de tecnologia.",
          date_produced: "2026-05-20",
          species_detail: { id: 12, name: "Portaria" },
          is_digitized: true,
          access_level: "OSTENSIVO",
          specific_metadata: { tipo_ato: "Exoneração" }
        }
      ]);
      setSpeciesList([
        { id: 10, name: "Decreto" },
        { id: 11, name: "Ofício" },
        { id: 12, name: "Portaria" }
      ]);
      setLoading(false);
    }, 600);

    return () => clearTimeout(timer);
  }, []);

  // Identifica o nome da espécie selecionada no filtro
  const activeSpeciesName = useMemo(() => {
    if (!selectedSpeciesFilter) return "";
    const found = speciesList.find(s => s.id.toString() === selectedSpeciesFilter);
    return found ? found.name.toLowerCase() : "";
  }, [selectedSpeciesFilter, speciesList]);

  // Filtragem dinâmica de alta performance (Geral + Espécie + Metadado Específico de Portaria)
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || (
        doc.identifier?.toLowerCase().includes(query) ||
        doc.title_or_subject?.toLowerCase().includes(query) ||
        doc.species_detail?.name?.toLowerCase().includes(query)
      );

      const matchesSpecies = !selectedSpeciesFilter || (
        doc.species_detail?.id.toString() === selectedSpeciesFilter
      );

      let matchesTipoAto = true;
      if (activeSpeciesName === "portaria" && tipoAtoFilter) {
        const metadadoTipoAto = doc.specific_metadata?.tipo_ato;
        matchesTipoAto = typeof metadadoTipoAto === 'string' && metadadoTipoAto.toLowerCase().includes(tipoAtoFilter.toLowerCase());
      }

      return matchesSearch && matchesSpecies && matchesTipoAto;
    });
  }, [documents, searchQuery, selectedSpeciesFilter, activeSpeciesName, tipoAtoFilter]);

  // Estatísticas Rápidas de Transparência
  const stats = useMemo(() => {
    const total = documents.length;
    const digitized = documents.filter(d => d.is_digitized).length;
    const digitizedPercent = total > 0 ? Math.round((digitized / total) * 100) : 0;
    return { total, digitized, digitizedPercent };
  }, [documents]);

  // Distribuição Dinâmica de Espécies para Leitura Geral
  const speciesStats = useMemo(() => {
    const statsMap: Record<string, number> = {};
    documents.forEach(doc => {
      const name = doc.species_detail?.name || "Outros";
      statsMap[name] = (statsMap[name] || 0) + 1;
    });
    return Object.entries(statsMap).map(([name, count]) => ({ name, count }));
  }, [documents]);

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 flex flex-col">
      
      {/* HEADER DO CIDADÃO */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/80 backdrop-blur-md shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white font-extrabold text-lg shadow-sm">
              D
            </span>
            <div className="flex flex-col">
              <span className="text-md font-bold tracking-tight leading-none text-foreground flex items-center gap-1.5">
                Codex Locus
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/10">
                  DEMO
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
                Portal de Transparência
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => router.push('/')}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Voltar para Produção (Real)
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => router.push('/login')}
              className="text-xs font-semibold border-border text-foreground hover:bg-muted"
            >
              Área Restrita (Servidores)
            </Button>
          </div>
        </div>
      </header>

      {/* HERO SECTION DE CONSULTA */}
      <section className="relative overflow-hidden bg-muted/30 border-b border-border/50 py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6 sm:space-y-8">
          <h1 className="text-4xl font-extrabold text-foreground tracking-tight sm:text-5xl leading-none">
            Pesquisa Pública <span className="text-amber-500 font-semibold">(Demonstração)</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Consulte a ementa, data e o status de digitalização de forma simulada. Ideal para demonstrações offline, apresentações e testes visuais.
          </p>
          
          {/* GRID DE FILTROS E PESQUISA DO CIDADÃO */}
          <div className="max-w-2xl mx-auto flex flex-col md:flex-row gap-3">
            {/* Campo de Pesquisa Geral */}
            <div className="flex-1 relative shadow-sm rounded-lg overflow-hidden border border-border bg-card focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 transition-all duration-200">
              <Input 
                type="text"
                placeholder="Pesquise por identificador ou assunto na demonstração..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-12 border-0 bg-transparent px-4 pr-12 text-md placeholder:text-muted-foreground"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-muted-foreground">
                🔍
              </div>
            </div>

            {/* Seletor de Espécie */}
            <div className="w-full md:w-48 shadow-sm">
              <select 
                value={selectedSpeciesFilter} 
                onChange={(e) => {
                  setSelectedSpeciesFilter(e.target.value);
                  setTipoAtoFilter(""); 
                }}
                className="flex h-12 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors duration-200 font-semibold"
              >
                <option value="">Todas Espécies</option>
                {speciesList.map(s => (
                  <option key={s.id} value={s.id.toString()}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Filtro Específico do Metadado da Portaria */}
          {activeSpeciesName === "portaria" && (
            <div className="max-w-md mx-auto animate-in slide-in-from-top-2 duration-200">
              <Input
                placeholder="Filtrar por Tipo de Ato (ex: Nomeação, Exoneração)..."
                value={tipoAtoFilter}
                onChange={(e) => setTipoAtoFilter(e.target.value)}
                className="h-10 border border-border bg-card/60 px-4 text-sm placeholder:text-muted-foreground rounded-lg"
              />
            </div>
          )}
        </div>

        <div className="absolute top-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
          <div className="absolute -top-[10%] -left-[10%] w-[30%] h-[40%] rounded-full bg-amber-500/5 blur-3xl"></div>
          <div className="absolute top-[40%] -right-[10%] w-[30%] h-[40%] rounded-full bg-amber-500/5 blur-3xl"></div>
        </div>
      </section>

      {/* PAINEL CENTRAL (MÉTRICAS + RESULTADOS) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-300">
        
        {/* Banner de Aviso do Sandbox */}
        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-400 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-start sm:items-center space-x-3">
            <span className="text-lg shrink-0">💡</span>
            <div>
              <p className="font-bold text-foreground">Modo de Demonstração Ativo (Offline Sandbox)</p>
              <p className="text-xs text-muted-foreground">Você está interagindo com dados locais simulados. Excelente para apresentações comerciais e validação visual de recursos.</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => router.push('/')}
            className="text-xs border-amber-500/20 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 shrink-0 bg-background"
          >
            Acessar Dados em Tempo Real
          </Button>
        </div>

        {/* CARDS ESTATÍSTICOS PÚBLICOS */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card className="border-border/60 shadow-sm bg-card hover:border-amber-500/10 transition-all duration-300">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Documentos Catalogados
              </CardDescription>
              <CardTitle className="text-3xl font-extrabold text-foreground mt-1">
                {loading ? "..." : stats.total}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Registros disponíveis para consulta pública</p>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm bg-card hover:border-emerald-500/10 transition-all duration-300">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Acervo Digitalizado
              </CardDescription>
              <CardTitle className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {loading ? "..." : stats.digitizedPercent + "%"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Documentos com cópia digital disponível</p>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm bg-card hover:border-primary/10 transition-all duration-300">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Estado da Conexão
              </CardDescription>
              <CardTitle className="text-3xl font-extrabold text-amber-500 mt-1">
                Simulado
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Isolado localmente contra quedas de servidor</p>
            </CardContent>
          </Card>
        </div>

        {/* SEÇÃO DE LEITURA GERAL DO ACERVO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Eficiência de Digitalização e Distribuição Física/Digital */}
          <Card className="lg:col-span-4 border-border shadow-sm bg-card flex flex-col justify-between">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold text-foreground">Eficiência de Digitalização</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">Proporção de documentos públicos disponíveis online.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 flex-1 flex flex-col justify-center">
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-semibold text-foreground">
                  <span>Percentual Digitalizado</span>
                  <span>{loading ? "..." : `${stats.digitizedPercent}%`}</span>
                </div>
                <div className="w-full h-3.5 bg-muted rounded-full overflow-hidden border border-border shadow-inner">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full transition-all duration-500 ease-out" 
                    style={{ width: `${loading ? 0 : stats.digitizedPercent}%` }}
                    role="progressbar"
                    aria-valuenow={stats.digitizedPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progresso de digitalização do acervo"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center pt-2">
                <div className="p-2.5 bg-muted/40 border border-border rounded-md">
                  <span className="block text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {loading ? "..." : documents.filter(d => d.is_digitized).length}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Digitais</span>
                </div>
                <div className="p-2.5 bg-muted/40 border border-border rounded-md">
                  <span className="block text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                    {loading ? "..." : documents.filter(d => !d.is_digitized).length}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Físicos</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Distribuição por Espécie Documental */}
          <Card className="lg:col-span-8 border-border shadow-sm bg-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold text-foreground">Distribuição por Espécie</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">Volumetria de documentos categorizados por espécie no acervo público.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="min-h-[140px] flex items-center justify-center text-muted-foreground text-sm font-medium animate-pulse">
                  Analisando volumetria de espécies...
                </div>
              ) : speciesStats.length === 0 ? (
                <div className="min-h-[140px] flex items-center justify-center text-muted-foreground text-sm italic">
                  Nenhuma espécie identificada no acervo público.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {speciesStats.map((item) => (
                    <div 
                      key={item.name} 
                      className="p-4 bg-muted/30 border border-border hover:border-amber-500/20 rounded-lg flex flex-col justify-between transition-all hover:shadow-sm"
                    >
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide truncate">
                        {item.name}
                      </span>
                      <div className="flex items-baseline space-x-1.5 mt-2.5">
                        <span className="text-3xl font-extrabold text-foreground leading-none">
                          {item.count}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-semibold">
                          {item.count === 1 ? "documento" : "documentos"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* TABELA DE REGISTROS PÚBLICOS */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4 border-b border-border/50">
            <CardTitle className="text-lg font-bold text-foreground">Consulta Pública Arquivística</CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Resultados da busca transparente. Filtre acima por ementa ou espécie.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
                <p className="text-muted-foreground text-sm font-medium">Carregando acervo simulado de demonstração...</p>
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
                      <TableHead className="font-bold text-foreground py-3.5">Assunto / Ementa</TableHead>
                      <TableHead className="font-bold text-foreground py-3.5">Espécie</TableHead>
                      {activeSpeciesName === "portaria" && (
                        <TableHead className="font-bold text-foreground py-3.5 animate-in fade-in duration-200">
                          Tipo de Ato
                        </TableHead>
                      )}
                      <TableHead className="font-bold text-foreground py-3.5 pr-4 text-center">Arquivo Digital</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDocuments.map((doc) => (
                      <TableRow 
                        key={doc.id}
                        className="border-b border-border/40 hover:bg-muted/20 transition-colors"
                      >
                        <TableCell className="font-semibold text-foreground py-3.5 pl-4">{doc.identifier}</TableCell>
                        <TableCell className="max-w-xl truncate text-muted-foreground py-3.5">{doc.title_or_subject}</TableCell>
                        <TableCell className="text-muted-foreground py-3.5">{doc.species_detail?.name || 'N/A'}</TableCell>
                        {activeSpeciesName === "portaria" && (
                          <TableCell className="text-foreground py-3.5 font-semibold animate-in fade-in duration-200">
                            {doc.specific_metadata?.tipo_ato || (
                              <span className="text-muted-foreground/30 italic font-medium">Não especificado</span>
                            )}
                          </TableCell>
                        )}
                        <TableCell className="py-3.5 pr-4 text-center select-none">
                          {doc.is_digitized ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10">
                              ✓ Disponível
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/10">
                              Apenas Físico
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* RODAPÉ DO CIDADÃO */}
      <footer className="border-t border-border/50 bg-card py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-muted-foreground space-y-1">
          <p>© 2026 Codex Locus. Todos os direitos reservados. Portal de Transparência Pública Corporativa.</p>
          <p className="text-[10px] opacity-70">
            Ambiente de Sandbox (Demonstração). Para consultar o acervo real, retorne ao{" "}
            <Link href="/" className="text-amber-500 hover:underline font-semibold">
              Portal de Produção
            </Link>.
          </p>
        </div>
      </footer>
    </div>
  );
}
